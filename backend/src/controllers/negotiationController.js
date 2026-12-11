import { AppError } from "../middleware/errorMiddleware.js";
import { Negotiation, Notification, Product } from "../models/index.js";

const isExpired = (neg) => neg.expiresAt && new Date(neg.expiresAt) < new Date();

/**
 * POST /api/negotiations
 * Buyer submits a price offer on an approved product.
 */
export const createNegotiationOffer = async (req, res) => {
  const { productId, quantity = 1, offerPrice, note = "" } = req.body;
  const qty = Math.max(1, parseInt(quantity, 10) || 1);
  const buyerOfferPrice = Number(offerPrice);

  const product = await Product.findOne({
    _id: productId,
    isActive: true,
    approvalStatus: "APPROVED"
  });
  if (!product) {
    throw new AppError("Approved product not found.", 404);
  }

  const originalUnitPrice = Number(product.effectivePrice ?? product.price);
  if (Number.isNaN(buyerOfferPrice) || buyerOfferPrice <= 0 || buyerOfferPrice >= originalUnitPrice) {
    throw new AppError(
      `Offer price must be greater than ₹0 and lower than current unit price (₹${originalUnitPrice}).`,
      400
    );
  }

  const minFloor =
    product.minNegotiablePrice !== null && product.minNegotiablePrice !== undefined
      ? Number(product.minNegotiablePrice)
      : Number((originalUnitPrice * 0.7).toFixed(2));

  if (buyerOfferPrice < minFloor) {
    throw new AppError(
      "Offer is below the seller's acceptable price threshold. Please submit a closer offer.",
      400
    );
  }

  const negotiation = await Negotiation.create({
    buyerId: req.user._id,
    sellerId: product.sellerId || null,
    productId: product._id,
    productName: product.name,
    originalUnitPrice,
    minAcceptablePrice: minFloor,
    quantity: qty,
    buyerOfferPrice,
    status: "PENDING_SELLER",
    history: [
      {
        actorRole: "BUYER",
        actorId: req.user._id,
        action: "OFFER_SUBMITTED",
        amount: buyerOfferPrice,
        note: String(note || "").trim()
      }
    ]
  });

  if (product.sellerId) {
    await Notification.create({
      userId: product.sellerId,
      title: "New Price Offer Received",
      message: `${req.user.name} offered ₹${buyerOfferPrice}/unit for ${qty}× ${product.name}.`,
      type: "SYSTEM",
      relatedId: String(negotiation._id)
    });
  }

  const json = negotiation.toJSON();
  res.status(201).json({
    success: true,
    message: "Price offer submitted to seller.",
    negotiation: json,
    data: json
  });
};

/**
 * GET /api/negotiations/my
 * List negotiations for buyer or seller.
 */
export const getMyNegotiations = async (req, res) => {
  const filter =
    req.user.role === "ADMIN"
      ? {}
      : req.user.role === "SELLER"
        ? { sellerId: req.user._id }
        : { buyerId: req.user._id };

  const docs = await Negotiation.find(filter)
    .populate("buyerId", "name email")
    .populate("productId", "name imageUrl price category")
    .sort({ createdAt: -1 });

  const list = docs.map((d) => {
    const json = d.toJSON();
    // Never leak seller's private minAcceptablePrice floor to buyers
    if (req.user.role === "BUYER") {
      delete json.minAcceptablePrice;
    }
    return json;
  });

  res.status(200).json({
    success: true,
    negotiations: list,
    data: { negotiations: list }
  });
};

/**
 * PATCH /api/negotiations/:id/respond
 * Seller accepts, rejects, or counters an active offer.
 */
export const sellerRespondToNegotiation = async (req, res) => {
  const { action, counterPrice, note = "" } = req.body;
  const act = String(action || "").toUpperCase();

  const neg = await Negotiation.findById(req.params.id);
  if (!neg) throw new AppError("Negotiation not found.", 404);

  const ownsListing =
    req.user.role === "ADMIN" ||
    (neg.sellerId && String(neg.sellerId) === String(req.user._id));
  if (!ownsListing) {
    throw new AppError("Access denied. You do not own this product listing.", 403);
  }

  if (isExpired(neg)) {
    neg.status = "EXPIRED";
    await neg.save();
    throw new AppError("This negotiation offer has expired.", 400);
  }

  if (!["PENDING_SELLER", "COUNTERED"].includes(neg.status)) {
    throw new AppError(`Cannot respond to negotiation in status ${neg.status}.`, 400);
  }

  if (act === "ACCEPT") {
    neg.status = "ACCEPTED";
    neg.finalAgreedPrice = neg.buyerOfferPrice;
    neg.history.push({
      actorRole: "SELLER",
      actorId: req.user._id,
      action: "OFFER_ACCEPTED",
      amount: neg.buyerOfferPrice,
      note: String(note || "").trim()
    });
  } else if (act === "REJECT") {
    neg.status = "REJECTED";
    neg.history.push({
      actorRole: "SELLER",
      actorId: req.user._id,
      action: "OFFER_REJECTED",
      note: String(note || "").trim()
    });
  } else if (act === "COUNTER") {
    const cPrice = Number(counterPrice);
    if (Number.isNaN(cPrice) || cPrice <= 0 || cPrice > neg.originalUnitPrice) {
      throw new AppError("Counter price must be between ₹1 and original unit price.", 400);
    }
    if (neg.minAcceptablePrice && cPrice < neg.minAcceptablePrice) {
      throw new AppError("Counter price cannot be below configured minimum acceptable price.", 400);
    }
    neg.sellerCounterPrice = cPrice;
    neg.status = "COUNTERED";
    neg.history.push({
      actorRole: "SELLER",
      actorId: req.user._id,
      action: "COUNTER_OFFERED",
      amount: cPrice,
      note: String(note || "").trim()
    });
  } else {
    throw new AppError("action must be ACCEPT, REJECT, or COUNTER.", 400);
  }

  await neg.save();

  await Notification.create({
    userId: neg.buyerId,
    title: `Price Offer ${neg.status}`,
    message: `Seller updated your offer for ${neg.productName}: ${neg.status}${neg.finalAgreedPrice ? ` at ₹${neg.finalAgreedPrice}` : neg.sellerCounterPrice ? ` (Counter: ₹${neg.sellerCounterPrice})` : ""}.`,
    type: "SYSTEM",
    relatedId: String(neg._id)
  });

  res.status(200).json({
    success: true,
    message: `Negotiation ${neg.status.toLowerCase()}.`,
    negotiation: neg.toJSON(),
    data: neg.toJSON()
  });
};

/**
 * PATCH /api/negotiations/:id/buyer-respond
 * Buyer accepts or rejects a seller's counteroffer.
 */
export const buyerRespondToCounter = async (req, res) => {
  const act = String(req.body.action || "").toUpperCase();
  const neg = await Negotiation.findById(req.params.id);
  if (!neg) throw new AppError("Negotiation not found.", 404);

  if (String(neg.buyerId) !== String(req.user._id)) {
    throw new AppError("Access denied. Only the offer owner can respond.", 403);
  }

  if (isExpired(neg)) {
    neg.status = "EXPIRED";
    await neg.save();
    throw new AppError("This negotiation has expired.", 400);
  }

  if (neg.status !== "COUNTERED") {
    throw new AppError("Only COUNTERED negotiations can be responded to by the buyer.", 400);
  }

  if (act === "ACCEPT") {
    neg.status = "ACCEPTED";
    neg.finalAgreedPrice = neg.sellerCounterPrice;
    neg.history.push({
      actorRole: "BUYER",
      actorId: req.user._id,
      action: "COUNTER_ACCEPTED",
      amount: neg.sellerCounterPrice
    });
  } else if (act === "REJECT") {
    neg.status = "REJECTED";
    neg.history.push({
      actorRole: "BUYER",
      actorId: req.user._id,
      action: "COUNTER_REJECTED"
    });
  } else {
    throw new AppError("action must be ACCEPT or REJECT.", 400);
  }

  await neg.save();
  const json = neg.toJSON();
  delete json.minAcceptablePrice;

  res.status(200).json({
    success: true,
    message: `Counteroffer ${neg.status.toLowerCase()}.`,
    negotiation: json,
    data: json
  });
};
