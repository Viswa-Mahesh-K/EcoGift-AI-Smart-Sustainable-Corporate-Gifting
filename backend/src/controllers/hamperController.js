import mongoose from "mongoose";
import { AppError } from "../middleware/errorMiddleware.js";
import { Hamper, Inventory, Product } from "../models/index.js";

/**
 * Ensure the requester owns the hamper (or is an ADMIN).
 */
const assertHamperOwnership = (hamper, user) => {
  if (user.role === "ADMIN") return;
  if (String(hamper.userId) !== String(user._id)) {
    throw new AppError("Access denied. You do not own this hamper.", 403);
  }
};

/**
 * Merge duplicate productIds, validate existence/active status/stock,
 * and calculate unitPrice & totalPrice strictly from database records.
 */
const buildValidatedHamperItems = async (rawItems) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new AppError("At least one product item is required.", 400);
  }

  // Merge duplicate productIds by summing quantities
  const mergedMap = new Map();
  for (const item of rawItems) {
    const prodId = String(item.productId || "").trim();
    if (!mongoose.Types.ObjectId.isValid(prodId)) {
      throw new AppError(`Invalid productId: ${prodId}`, 400);
    }

    const qty = parseInt(item.quantity, 10);
    if (!Number.isInteger(qty) || qty < 1) {
      throw new AppError("Each item quantity must be at least 1.", 400);
    }

    mergedMap.set(prodId, (mergedMap.get(prodId) || 0) + qty);
  }

  const productIds = Array.from(mergedMap.keys());
  const [products, inventories] = await Promise.all([
    Product.find({ _id: { $in: productIds }, isActive: true, approvalStatus: "APPROVED" }),
    Inventory.find({ productId: { $in: productIds } })
  ]);

  const productMap = new Map(products.map((p) => [String(p._id), p]));
  const invMap = new Map(inventories.map((inv) => [String(inv.productId), inv]));

  const validatedItems = [];
  let totalPrice = 0;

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

    const unitPrice = Number(product.effectivePrice ?? product.price);
    totalPrice = Number((totalPrice + unitPrice * quantity).toFixed(2));

    validatedItems.push({
      productId: product._id,
      productName: product.name,
      quantity,
      unitPrice
    });
  }

  return { items: validatedItems, totalPrice };
};

const VALID_HAMPER_WRAPS = [
  "ECO_KRAFT",
  "ROYAL_NAVY",
  "VELVET_PURPLE",
  "GOLD_CELEBRATION",
  "Classic",
  "Luxury",
  "Minimal",
  "Floral",
  "Celebration",
  "Premium"
];

const FREE_HAMPER_WRAPS = new Set(["ECO_KRAFT", "Classic", "Minimal"]);

const normalizeHamperWrap = (wrapStyle = "ECO_KRAFT") => {
  const raw = String(wrapStyle || "ECO_KRAFT").trim();
  const exact = VALID_HAMPER_WRAPS.find((w) => w.toLowerCase() === raw.toLowerCase());
  return exact || "ECO_KRAFT";
};

const computeHamperCharges = ({ itemsSubtotal, wrapStyle = "ECO_KRAFT", greetingCardMessage = "" }) => {
  const normalizedWrap = normalizeHamperWrap(wrapStyle);
  const hasCard = Boolean(String(greetingCardMessage || "").trim());
  const customizationCharge = !FREE_HAMPER_WRAPS.has(normalizedWrap) || hasCard ? 149 : 0;
  const shippingCharge = itemsSubtotal >= 2500 ? 0 : 149;
  const totalPrice = Number((itemsSubtotal + customizationCharge + shippingCharge).toFixed(2));
  return {
    wrapStyle: normalizedWrap,
    customizationCharge,
    shippingCharge,
    totalPrice
  };
};

const sanitizeHamper3DFields = (body = {}) => {
  const out = {};
  if (typeof body.boxColor === "string") out.boxColor = body.boxColor.trim();
  if (typeof body.ribbonColor === "string") out.ribbonColor = body.ribbonColor.trim();
  if (typeof body.greetingCardMessage === "string") out.greetingCardMessage = body.greetingCardMessage.trim().slice(0, 400);
  if (typeof body.greetingTitle === "string") out.greetingTitle = body.greetingTitle.trim().slice(0, 100);
  if (typeof body.occasion === "string") out.occasion = body.occasion.trim().slice(0, 80);
  if (typeof body.recipientName === "string") out.recipientName = body.recipientName.trim().slice(0, 80);
  if (typeof body.senderName === "string") out.senderName = body.senderName.trim().slice(0, 80);
  if (["SMALL", "MEDIUM", "LARGE"].includes(String(body.boxSize || "").toUpperCase())) {
    out.boxSize = String(body.boxSize).toUpperCase();
  }
  if (["ELEGANT", "BOTANICAL", "MODERN", "FESTIVE", "MINIMAL"].includes(String(body.cardStyle || "").toUpperCase())) {
    out.cardStyle = String(body.cardStyle).toUpperCase();
  }
  if (["SERIF", "SCRIPT", "MODERN"].includes(String(body.fontStyle || "").toUpperCase())) {
    out.fontStyle = String(body.fontStyle).toUpperCase();
  }
  if (Array.isArray(body.decorations)) {
    out.decorations = Array.from(
      new Set(body.decorations.map((d) => String(d).trim()).filter(Boolean))
    );
  }
  return out;
};

const recalculateTotal = (items) => {
  return Number(
    items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0).toFixed(2)
  );
};

/**
 * POST /api/hampers
 * Create a custom hamper using database product prices and stock validation.
 */
export const createHamper = async (req, res) => {
  const hamperName = (req.body.hamperName || req.body.name || "").trim();
  if (!hamperName) {
    throw new AppError("Hamper name is required.", 400);
  }

  const { items, totalPrice: itemsSubtotal } = await buildValidatedHamperItems(req.body.items);
  const { wrapStyle, customizationCharge, shippingCharge, totalPrice } = computeHamperCharges({
    itemsSubtotal,
    wrapStyle: req.body.wrapStyle,
    greetingCardMessage: req.body.greetingCardMessage
  });
  const fields3D = sanitizeHamper3DFields(req.body);

  const hamper = await Hamper.create({
    userId: req.user._id,
    hamperName,
    items,
    wrapStyle,
    boxColor: fields3D.boxColor || "#1e1b4b",
    ribbonColor: fields3D.ribbonColor || "#f97316",
    boxSize: fields3D.boxSize || "MEDIUM",
    greetingTitle: fields3D.greetingTitle || "A Special Gift For You",
    greetingCardMessage: fields3D.greetingCardMessage || "",
    occasion: fields3D.occasion || "",
    recipientName: fields3D.recipientName || "",
    senderName: fields3D.senderName || "",
    cardStyle: fields3D.cardStyle || "ELEGANT",
    fontStyle: fields3D.fontStyle || "SERIF",
    decorations: fields3D.decorations || [],
    customizationCharge,
    shippingCharge,
    emotionScore: req.body.emotionScore !== undefined && req.body.emotionScore !== null ? Number(req.body.emotionScore) : null,
    totalPrice,
    status: "SAVED"
  });

  const hamperJson = hamper.toJSON();
  res.status(201).json({
    success: true,
    message: "Custom hamper created successfully.",
    hamper: hamperJson,
    data: hamperJson
  });
};

/**
 * GET /api/hampers | GET /api/hampers/my
 * List hampers owned by the authenticated user (admins see all if ?all=true).
 */
export const getMyHampers = async (req, res) => {
  const filter =
    req.user.role === "ADMIN" && req.query.all === "true"
      ? {}
      : { userId: req.user._id };

  const hampers = await Hamper.find(filter).sort({ updatedAt: -1, createdAt: -1 });
  const items = hampers.map((h) => h.toJSON());

  res.status(200).json({
    success: true,
    content: items,
    hampers: items,
    data: {
      hampers: items
    }
  });
};

/**
 * GET /api/hampers/:id
 * Retrieve a single hamper (owner or ADMIN only).
 */
export const getHamperById = async (req, res) => {
  const hamper = await Hamper.findById(req.params.id).populate(
    "items.productId",
    "name category price imageUrl isEcoFriendly"
  );

  if (!hamper) {
    throw new AppError("Hamper not found.", 404);
  }

  assertHamperOwnership(hamper, req.user);

  const hamperJson = hamper.toJSON();
  res.status(200).json({
    success: true,
    hamper: hamperJson,
    data: hamperJson
  });
};

/**
 * PUT /api/hampers/:id
 * Update hamper name and/or replace hamper items with live price & stock validation.
 */
export const updateHamper = async (req, res) => {
  const hamper = await Hamper.findById(req.params.id);
  if (!hamper) {
    throw new AppError("Hamper not found.", 404);
  }

  assertHamperOwnership(hamper, req.user);

  const nextName = req.body.hamperName ?? req.body.name;
  if (typeof nextName === "string" && nextName.trim()) {
    hamper.hamperName = nextName.trim();
  }

  const fields3D = sanitizeHamper3DFields(req.body);
  Object.assign(hamper, fields3D);
  if (req.body.emotionScore !== undefined && req.body.emotionScore !== null) {
    hamper.emotionScore = Number(req.body.emotionScore);
  }

  let itemsSubtotal = recalculateTotal(hamper.items);
  if (req.body.items !== undefined) {
    const validated = await buildValidatedHamperItems(req.body.items);
    hamper.items = validated.items;
    itemsSubtotal = validated.totalPrice;
  }

  const charges = computeHamperCharges({
    itemsSubtotal,
    wrapStyle: req.body.wrapStyle ?? hamper.wrapStyle,
    greetingCardMessage: hamper.greetingCardMessage
  });
  hamper.wrapStyle = charges.wrapStyle;
  hamper.customizationCharge = charges.customizationCharge;
  hamper.shippingCharge = charges.shippingCharge;
  hamper.totalPrice = charges.totalPrice;

  await hamper.save();
  const hamperJson = hamper.toJSON();

  res.status(200).json({
    success: true,
    message: "Hamper updated successfully.",
    hamper: hamperJson,
    data: hamperJson
  });
};

/**
 * POST /api/hampers/:hamperId/items
 * Add a product (or update its quantity) inside an existing hamper.
 */
export const addProductToHamper = async (req, res) => {
  const { hamperId } = req.params;
  const { productId, quantity = 1 } = req.body;

  const hamper = await Hamper.findById(hamperId);
  if (!hamper) {
    throw new AppError("Hamper not found.", 404);
  }

  assertHamperOwnership(hamper, req.user);

  const mergedItems = hamper.items.map((item) => ({
    productId: String(item.productId),
    quantity: item.quantity
  }));

  const targetQty = parseInt(quantity, 10);
  if (!Number.isInteger(targetQty) || targetQty < 1) {
    throw new AppError("Quantity must be at least 1.", 400);
  }

  mergedItems.push({ productId: String(productId), quantity: targetQty });

  const { items, totalPrice } = await buildValidatedHamperItems(mergedItems);
  hamper.items = items;
  hamper.totalPrice = totalPrice;
  await hamper.save();

  const hamperJson = hamper.toJSON();
  res.status(200).json({
    success: true,
    message: "Product added to hamper.",
    hamper: hamperJson,
    data: hamperJson
  });
};

/**
 * DELETE /api/hampers/:hamperId/items/:productId
 * Remove a product from a hamper and recalculate totalPrice.
 */
export const removeProductFromHamper = async (req, res) => {
  const { hamperId, productId } = req.params;

  const hamper = await Hamper.findById(hamperId);
  if (!hamper) {
    throw new AppError("Hamper not found.", 404);
  }

  assertHamperOwnership(hamper, req.user);

  const initialCount = hamper.items.length;
  hamper.items = hamper.items.filter(
    (item) => String(item.productId) !== String(productId)
  );

  if (hamper.items.length === initialCount) {
    throw new AppError("Product not found in this hamper.", 404);
  }

  hamper.totalPrice = recalculateTotal(hamper.items);
  await hamper.save();

  const hamperJson = hamper.toJSON();
  res.status(200).json({
    success: true,
    message: "Product removed from hamper.",
    hamper: hamperJson,
    data: hamperJson
  });
};

/**
 * DELETE /api/hampers/:id
 * Delete a hamper owned by the user (or ADMIN).
 */
export const deleteHamper = async (req, res) => {
  const hamper = await Hamper.findById(req.params.id);
  if (!hamper) {
    throw new AppError("Hamper not found.", 404);
  }

  assertHamperOwnership(hamper, req.user);

  await Hamper.findByIdAndDelete(req.params.id);

  res.status(200).json({
    success: true,
    message: "Hamper deleted successfully."
  });
};
