import crypto from "node:crypto";
import mongoose from "mongoose";
import { AppError } from "../middleware/errorMiddleware.js";
import {
  Company,
  Hamper,
  Inventory,
  Product,
  Quotation,
  User
} from "../models/index.js";
import { calculateQuotationPricing } from "./pricingService.js";

const DEFAULT_VALIDITY_DAYS = 15;

const generateQuotationNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `QTN-${datePart}-${randomPart}`;
};

const assertQuotationAccess = async (quotation, user) => {
  if (user.role === "ADMIN") return;
  if (String(quotation.userId) === String(user._id)) return;
  if (user.role === "SELLER") {
    const productIds = (quotation.items || []).map((i) => i.productId);
    const ownsAny = await Product.exists({ _id: { $in: productIds }, sellerId: user._id });
    if (ownsAny) return;
  }
  throw new AppError("Access denied. You do not have permission to access this quotation.", 403);
};

const assertQuotationOwner = (quotation, user) => {
  if (String(quotation.userId) !== String(user._id)) {
    throw new AppError("Only the quotation owner can perform this action.", 403);
  }
};

/**
 * Mark quotation EXPIRED in MongoDB if its validity date has passed while still open.
 */
export const syncExpiryIfNeeded = async (quotation) => {
  const openStatuses = new Set(["DRAFT", "PENDING", "SENT", "REVISION_REQUESTED"]);
  if (
    openStatuses.has(quotation.status) &&
    quotation.validUntil &&
    new Date(quotation.validUntil) < new Date()
  ) {
    quotation.status = "EXPIRED";
    await quotation.save();
  }
  return quotation;
};

/**
 * Resolve & validate quotation line items against live MongoDB products and inventory.
 */
const buildSnapshotItems = async (rawItems, multiplier = 1, session = null) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new AppError("At least one product item is required to generate a quotation.", 400);
  }

  const mergedMap = new Map();
  for (const item of rawItems) {
    const productId = String(item.productId || "").trim();
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      throw new AppError(`Invalid productId: ${productId}`, 400);
    }

    const baseQty = parseInt(item.quantity, 10);
    if (!Number.isInteger(baseQty) || baseQty < 1) {
      throw new AppError("Each item quantity must be at least 1.", 400);
    }

    mergedMap.set(productId, (mergedMap.get(productId) || 0) + baseQty * multiplier);
  }

  const productIds = Array.from(mergedMap.keys());
  const [products, inventories] = await Promise.all([
    Product.find({ _id: { $in: productIds }, isActive: true }).session(session),
    Inventory.find({ productId: { $in: productIds } }).session(session)
  ]);

  const productMap = new Map(products.map((p) => [String(p._id), p]));
  const invMap = new Map(inventories.map((inv) => [String(inv.productId), inv]));

  const snapshotItems = [];
  for (const [productId, quantity] of mergedMap.entries()) {
    const product = productMap.get(productId);
    if (!product) {
      throw new AppError(`Product not found or inactive: ${productId}`, 404);
    }

    const inventory = invMap.get(productId);
    const availableStock = inventory ? inventory.availableStock : 0;

    if (availableStock < quantity) {
      throw new AppError(
        `Insufficient stock for "${product.name}". Available: ${availableStock}, requested: ${quantity}.`,
        400
      );
    }

    const unitPrice = Number(product.price);
    const totalPrice = Number((unitPrice * quantity).toFixed(2));

    snapshotItems.push({
      productId: product._id,
      productName: product.name,
      quantity,
      unitPrice,
      totalPrice
    });
  }

  return snapshotItems;
};

/**
 * Create a new quotation from a hamperId or explicit items array.
 */
export const createQuotation = async ({ user, payload }) => {
  const {
    hamperId = null,
    items: rawItems = null,
    hamperCount = 1,
    recipientCount = 1,
    validDays = DEFAULT_VALIDITY_DAYS,
    isDraft = false,
    customizationCharge: rawCustomizationCharge,
    deliveryCharge: rawDeliveryCharge,
    includeDelivery = false,
    customizationNotes = "",
    termsAndConditions
  } = payload;

  const multiplier = Math.max(1, parseInt(hamperCount || recipientCount, 10) || 1);
  let sourceItems = rawItems;
  let linkedHamper = null;

  if (hamperId) {
    linkedHamper = await Hamper.findById(hamperId);
    if (!linkedHamper) {
      throw new AppError("Hamper not found.", 404);
    }
    if (user.role !== "ADMIN" && String(linkedHamper.userId) !== String(user._id)) {
      throw new AppError("Access denied. You do not own this hamper.", 403);
    }
    sourceItems = linkedHamper.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity
    }));
  }

  const snapshotItems = await buildSnapshotItems(sourceItems, multiplier);
  const resolvedCustomizationCharge =
    rawCustomizationCharge !== undefined && rawCustomizationCharge !== null && rawCustomizationCharge !== ""
      ? Math.max(0, Number(rawCustomizationCharge) || 0)
      : linkedHamper?.customizationCharge
        ? Number(linkedHamper.customizationCharge) * multiplier
        : 0;
  const resolvedDeliveryCharge =
    rawDeliveryCharge !== undefined && rawDeliveryCharge !== null && rawDeliveryCharge !== ""
      ? Math.max(0, Number(rawDeliveryCharge) || 0)
      : undefined;

  const pricing = calculateQuotationPricing(snapshotItems, {
    customizationCharge: resolvedCustomizationCharge,
    deliveryCharge: resolvedDeliveryCharge,
    applyStandardDelivery: Boolean(includeDelivery)
  });

  const days = Math.min(60, Math.max(1, parseInt(validDays, 10) || DEFAULT_VALIDITY_DAYS));
  const validUntil = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const quotation = await Quotation.create({
    quotationNumber: generateQuotationNumber(),
    version: 1,
    userId: user._id,
    companyId: user.companyId || null,
    hamperId: linkedHamper ? linkedHamper._id : null,
    items: snapshotItems,
    subtotal: pricing.subtotal,
    customizationCharge: pricing.customizationCharge,
    deliveryCharge: pricing.deliveryCharge,
    customizationNotes: String(customizationNotes || "").trim().slice(0, 400),
    discount: pricing.discount,
    taxAmount: pricing.taxAmount,
    grandTotal: pricing.grandTotal,
    status: isDraft ? "DRAFT" : "SENT",
    validUntil,
    ...(termsAndConditions && { termsAndConditions: String(termsAndConditions).trim() })
  });

  if (linkedHamper && linkedHamper.status !== "QUOTED") {
    linkedHamper.status = "QUOTED";
    await linkedHamper.save();
  }

  return { quotation, pricing };
};

/**
 * Retrieve quotations for the current user (or all for ADMIN if ?all=true).
 */
export const listQuotations = async ({ user, includeAll = false }) => {
  const isAdminAll = user.role === "ADMIN" && includeAll;
  let filter = { userId: user._id };
  if (isAdminAll) {
    filter = {};
  } else if (user.role === "SELLER") {
    const sellerProds = await Product.find({ sellerId: user._id }).select("_id");
    const prodIds = sellerProds.map((p) => p._id);
    filter = prodIds.length ? { "items.productId": { $in: prodIds } } : { _id: null };
  }
  const query = Quotation.find(filter).sort({ createdAt: -1 });
  if (isAdminAll || user.role === "SELLER") {
    query.populate("userId", "name email companyName phone");
  }
  const quotations = await query;

  await Promise.all(quotations.map((q) => syncExpiryIfNeeded(q)));
  return quotations.map((q) => {
    const json = q.toJSON();
    if ((isAdminAll || user.role === "SELLER") && q.userId && typeof q.userId === "object") {
      json.buyer = {
        id: String(q.userId._id),
        name: q.userId.name,
        email: q.userId.email,
        companyName: q.userId.companyName,
        phone: q.userId.phone
      };
      json.userId = String(q.userId._id);
    }
    return json;
  });
};

/**
 * Retrieve single quotation details with customer & company info for review or PDF generation.
 */
export const getQuotationDetails = async ({ quotationId, user }) => {
  const quotation = await Quotation.findById(quotationId);
  if (!quotation) {
    throw new AppError("Quotation not found.", 404);
  }

  await assertQuotationAccess(quotation, user);
  await syncExpiryIfNeeded(quotation);

  const [customer, company] = await Promise.all([
    User.findById(quotation.userId),
    quotation.companyId ? Company.findById(quotation.companyId) : Promise.resolve(null)
  ]);

  return { quotation, customer, company };
};

/**
 * Customer approves their quotation (strict prerequisite for bulk order placement).
 */
export const approveQuotation = async ({ quotationId, user }) => {
  const quotation = await Quotation.findById(quotationId);
  if (!quotation) {
    throw new AppError("Quotation not found.", 404);
  }

  assertQuotationOwner(quotation, user);
  await syncExpiryIfNeeded(quotation);

  if (quotation.status === "EXPIRED") {
    throw new AppError("This quotation has expired and cannot be approved.", 400);
  }
  if (quotation.status === "APPROVED") {
    throw new AppError("Quotation is already approved.", 400);
  }
  if (quotation.status === "REJECTED") {
    throw new AppError("Rejected quotations cannot be approved.", 400);
  }
  if (quotation.status === "REVISION_REQUESTED") {
    throw new AppError("Please review and approve the revised quotation version instead.", 400);
  }

  quotation.status = "APPROVED";
  quotation.approvedAt = new Date();
  await quotation.save();

  return quotation;
};

/**
 * Customer rejects a quotation.
 */
export const rejectQuotation = async ({ quotationId, user, reason = "" }) => {
  const quotation = await Quotation.findById(quotationId);
  if (!quotation) {
    throw new AppError("Quotation not found.", 404);
  }

  assertQuotationOwner(quotation, user);
  await syncExpiryIfNeeded(quotation);

  if (quotation.status === "APPROVED") {
    throw new AppError("Approved quotations cannot be rejected.", 400);
  }
  if (quotation.status === "EXPIRED") {
    throw new AppError("Expired quotations cannot be rejected.", 400);
  }

  quotation.status = "REJECTED";
  if (reason) {
    quotation.revisionNotes = String(reason).trim();
  }
  await quotation.save();

  return quotation;
};

export const adminUpdateQuotationStatus = async ({ quotationId, status, notes = "" }) => {
  const quotation = await Quotation.findById(quotationId);
  if (!quotation) {
    throw new AppError("Quotation not found.", 404);
  }

  const nextStatus = String(status || "").toUpperCase();
  const allowed = new Set(["DRAFT", "PENDING", "SENT", "APPROVED", "REJECTED", "REVISION_REQUESTED", "EXPIRED"]);
  if (!allowed.has(nextStatus)) {
    throw new AppError(`Invalid quotation status: ${status}`, 400);
  }

  quotation.status = nextStatus;
  if (nextStatus === "APPROVED" && !quotation.approvedAt) {
    quotation.approvedAt = new Date();
  }
  if (notes) {
    quotation.revisionNotes = String(notes).trim();
  }
  await quotation.save();
  return quotation;
};

/**
 * Seller responds to a quotation containing their product(s) with pricing/notes or status update.
 */
export const sellerRespondToQuotation = async ({ quotationId, user, status, notes = "" }) => {
  const quotation = await Quotation.findById(quotationId);
  if (!quotation) {
    throw new AppError("Quotation not found.", 404);
  }
  await assertQuotationAccess(quotation, user);

  const nextStatus = String(status || "SENT").toUpperCase();
  const allowedForSeller = new Set(["SENT", "REVISION_REQUESTED", "REJECTED"]);
  if (!allowedForSeller.has(nextStatus)) {
    throw new AppError("Sellers may update quotation status to SENT, REVISION_REQUESTED, or REJECTED.", 400);
  }

  quotation.status = nextStatus;
  if (notes) {
    quotation.revisionNotes = String(notes).trim();
  }
  await quotation.save();
  return quotation;
};

/**
 * Request a quotation revision: preserves the original snapshot as REVISION_REQUESTED
 * and generates a new quotation version (vN+1) in one transaction.
 */
export const requestQuotationRevision = async ({ quotationId, user, payload }) => {
  const existing = await Quotation.findById(quotationId);
  if (!existing) {
    throw new AppError("Quotation not found.", 404);
  }

  await assertQuotationAccess(existing, user);
  await syncExpiryIfNeeded(existing);

  if (["APPROVED", "REJECTED", "EXPIRED"].includes(existing.status)) {
    throw new AppError(
      `Cannot request a revision for a quotation with status "${existing.status}".`,
      400
    );
  }

  const nextSourceItems =
    Array.isArray(payload.items) && payload.items.length > 0
      ? payload.items
      : existing.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity
        }));

  const session = await mongoose.startSession();
  try {
    let newVersionDoc;

    await session.withTransaction(async () => {
      existing.status = "REVISION_REQUESTED";
      existing.revisionNotes = String(payload.notes || payload.reason || "Revision requested").trim();
      await existing.save({ session });

      const snapshotItems = await buildSnapshotItems(nextSourceItems, 1, session);
      const pricing = calculateQuotationPricing(snapshotItems);
      const validUntil = new Date(Date.now() + DEFAULT_VALIDITY_DAYS * 24 * 60 * 60 * 1000);

      const [created] = await Quotation.create(
        [
          {
            quotationNumber: generateQuotationNumber(),
            version: (existing.version || 1) + 1,
            parentQuotationId: existing._id,
            userId: existing.userId,
            companyId: existing.companyId,
            hamperId: existing.hamperId,
            items: snapshotItems,
            subtotal: pricing.subtotal,
            discount: pricing.discount,
            taxAmount: pricing.taxAmount,
            grandTotal: pricing.grandTotal,
            status: "SENT",
            revisionNotes: existing.revisionNotes,
            termsAndConditions: existing.termsAndConditions,
            validUntil
          }
        ],
        { session }
      );

      newVersionDoc = created;
    });

    return {
      previousQuotation: existing.toJSON(),
      revisedQuotation: newVersionDoc.toJSON()
    };
  } finally {
    await session.endSession();
  }
};
