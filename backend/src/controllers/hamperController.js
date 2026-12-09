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
    Product.find({ _id: { $in: productIds }, isActive: true }),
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

    const unitPrice = Number(product.price);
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

  const { items, totalPrice } = await buildValidatedHamperItems(req.body.items);

  const hamper = await Hamper.create({
    userId: req.user._id,
    hamperName,
    items,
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

  const hampers = await Hamper.find(filter).sort({ createdAt: -1 });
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

  if (req.body.items !== undefined) {
    const { items, totalPrice } = await buildValidatedHamperItems(req.body.items);
    hamper.items = items;
    hamper.totalPrice = totalPrice;
  }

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
