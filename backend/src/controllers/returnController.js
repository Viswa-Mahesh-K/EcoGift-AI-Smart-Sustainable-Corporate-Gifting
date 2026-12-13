import { uploadImageBuffer } from "../config/cloudinary.js";
import { generateJsonWithGemini, isGeminiConfigured } from "../config/gemini.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { Notification, Order, ReturnRequest } from "../models/index.js";

const classifyComplaintWithFallback = async ({ reason, description }) => {
  const fallbackMap = {
    DAMAGED: { aiCategory: "TRANSIT_DAMAGE", aiSuggestedResolution: "REPLACEMENT" },
    WRONG_ITEM: { aiCategory: "WRONG_DISPATCH", aiSuggestedResolution: "REPLACEMENT" },
    MISSING_PARTS: { aiCategory: "INCOMPLETE_KIT", aiSuggestedResolution: "REPLACEMENT" },
    QUALITY_ISSUE: { aiCategory: "QUALITY_DEFECT", aiSuggestedResolution: "REFUND" },
    NOT_AS_DESCRIBED: { aiCategory: "SPEC_MISMATCH", aiSuggestedResolution: "REFUND" },
    OTHER: { aiCategory: "GENERAL_INSPECTION", aiSuggestedResolution: "MANUAL_REVIEW" }
  };
  const base = fallbackMap[reason] || fallbackMap.OTHER;

  if (isGeminiConfigured()) {
    try {
      const ai = await generateJsonWithGemini({
        systemInstruction:
          "Categorize an e-commerce return complaint. Return only classification and non-binding recommendation; NEVER claim a refund is already approved.",
        prompt: JSON.stringify({
          reason,
          description,
          schema: {
            aiCategory: "TRANSIT_DAMAGE | QUALITY_DEFECT | WRONG_DISPATCH | INCOMPLETE_KIT | SPEC_MISMATCH",
            aiSuggestedResolution: "REPLACEMENT | REFUND | MANUAL_REVIEW",
            note: "short summary"
          }
        })
      });
      if (ai?.aiCategory && ["REPLACEMENT", "REFUND", "MANUAL_REVIEW"].includes(ai.aiSuggestedResolution)) {
        return {
          aiCategory: String(ai.aiCategory).slice(0, 60),
          aiSuggestedResolution: ai.aiSuggestedResolution,
          aiEligibilityNote: ai.note || "Eligible for authorized admin review."
        };
      }
    } catch {
      // fall through cleanly
    }
  }

  return {
    ...base,
    aiEligibilityNote: "Eligible under 30-day delivery policy. Subject to admin authorization."
  };
};

/**
 * POST /api/returns
 * Buyer submits a return/exchange request for an eligible order item (with optional evidence photos).
 */
export const createReturnRequest = async (req, res) => {
  const { orderId, productId, reason = "QUALITY_ISSUE", description } = req.body;

  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError("Order not found.", 404);
  }

  if (String(order.userId) !== String(req.user._id)) {
    throw new AppError("Access denied. You can only request returns for your own orders.", 403);
  }

  if (!["DELIVERED", "SHIPPED", "CONFIRMED"].includes(order.status)) {
    throw new AppError(
      `Returns are only allowed on confirmed, shipped, or delivered orders (current: ${order.status}).`,
      400
    );
  }

  const orderItem = order.items.find((i) => String(i.productId) === String(productId));
  if (!orderItem) {
    throw new AppError("Selected product was not part of this order.", 404);
  }

  const existing = await ReturnRequest.findOne({ orderId: order._id, productId: orderItem.productId });
  if (existing) {
    throw new AppError("A return request already exists for this order item.", 409);
  }

  const evidenceImages = [];
  const files = [];
  if (req.file?.buffer) files.push(req.file);
  if (Array.isArray(req.files?.images)) files.push(...req.files.images);
  for (const file of files) {
    const up = await uploadImageBuffer(file.buffer, "corporate-gifting/returns", file.mimetype);
    if (up?.imageUrl) evidenceImages.push(up.imageUrl);
  }

  const upperReason = String(reason || "OTHER").toUpperCase();
  const classification = await classifyComplaintWithFallback({
    reason: upperReason,
    description
  });

  const retReq = await ReturnRequest.create({
    orderId: order._id,
    orderNumber: order.orderNumber,
    buyerId: req.user._id,
    sellerId: orderItem.sellerId || null,
    productId: orderItem.productId,
    productName: orderItem.productName,
    quantity: orderItem.quantity,
    itemTotalAmount: orderItem.totalPrice,
    reason: upperReason,
    description: String(description).trim(),
    evidenceImages,
    aiCategory: classification.aiCategory,
    aiSuggestedResolution: classification.aiSuggestedResolution,
    aiEligibilityNote: classification.aiEligibilityNote,
    status: "REQUESTED"
  });

  if (orderItem.sellerId) {
    await Notification.create({
      userId: orderItem.sellerId,
      title: "Return Request Submitted",
      message: `Buyer requested a return for ${orderItem.productName} on order ${order.orderNumber}.`,
      type: "ORDER",
      relatedId: String(retReq._id)
    });
  }

  const json = retReq.toJSON();
  res.status(201).json({
    success: true,
    message: "Return request submitted for review.",
    returnRequest: json,
    data: json
  });
};

export const listReturnRequests = async (req, res) => {
  const filter =
    req.user.role === "ADMIN"
      ? {}
      : req.user.role === "SELLER"
        ? { sellerId: req.user._id }
        : { buyerId: req.user._id };

  if (req.query.status) {
    filter.status = String(req.query.status).toUpperCase();
  }

  const docs = await ReturnRequest.find(filter)
    .populate("buyerId", "name email")
    .sort({ createdAt: -1 });
  const returns = docs.map((r) => r.toJSON());

  res.status(200).json({
    success: true,
    returns,
    data: { returns }
  });
};

export const addSellerReturnNote = async (req, res) => {
  const retReq = await ReturnRequest.findById(req.params.id);
  if (!retReq) throw new AppError("Return request not found.", 404);

  if (req.user.role !== "ADMIN" && String(retReq.sellerId) !== String(req.user._id)) {
    throw new AppError("Access denied.", 403);
  }

  retReq.sellerNote = String(req.body.sellerNote || "").trim();
  if (retReq.status === "REQUESTED") {
    retReq.status = "SELLER_REVIEWED";
  }
  await retReq.save();

  res.status(200).json({
    success: true,
    message: "Seller inspection note recorded.",
    returnRequest: retReq.toJSON(),
    data: retReq.toJSON()
  });
};

export const adminProcessReturnRequest = async (req, res) => {
  const { status, resolutionType = "PENDING", adminNote = "" } = req.body;
  const targetStatus = String(status || "").toUpperCase();

  const retReq = await ReturnRequest.findById(req.params.id);
  if (!retReq) throw new AppError("Return request not found.", 404);

  retReq.status = targetStatus;
  retReq.resolutionType = String(resolutionType || "PENDING").toUpperCase();
  retReq.adminNote = String(adminNote || "").trim();
  retReq.processedBy = req.user._id;
  retReq.processedAt = new Date();
  await retReq.save();

  await Notification.create({
    userId: retReq.buyerId,
    title: `Return ${retReq.returnNumber} Updated`,
    message: `Your return request for ${retReq.productName} is now ${retReq.status}.`,
    type: "ORDER",
    relatedId: String(retReq._id)
  });

  res.status(200).json({
    success: true,
    message: `Return request marked as ${retReq.status}.`,
    returnRequest: retReq.toJSON(),
    data: retReq.toJSON()
  });
};
