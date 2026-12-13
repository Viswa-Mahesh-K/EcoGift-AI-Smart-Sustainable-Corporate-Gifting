import { AppError } from "../middleware/errorMiddleware.js";
import { Address, Cart, Inventory, Notification, Product, Wishlist } from "../models/index.js";
import { calculateQuotationPricing } from "../services/pricingService.js";
import { enrichProductsWithStock } from "./productController.js";

const formatPopulatedCart = async (cartDoc) => {
  if (!cartDoc || !cartDoc.items?.length) {
    return { items: [], subtotal: 0, discount: 0, taxAmount: 0, grandTotal: 0, totalItems: 0 };
  }

  const productIds = cartDoc.items.map((i) => i.productId);
  const products = await Product.find({
    _id: { $in: productIds },
    isActive: true,
    approvalStatus: "APPROVED"
  });
  const enriched = await enrichProductsWithStock(products);
  const productMap = new Map(enriched.map((p) => [String(p.id), p]));

  const items = [];
  let totalItems = 0;

  for (const row of cartDoc.items) {
    const product = productMap.get(String(row.productId));
    if (!product) continue;
    const qty = Math.max(1, Number(row.quantity) || 1);
    const unitPrice = Number(product.effectivePrice ?? product.price) || 0;
    items.push({
      ...product,
      productId: product.id,
      unitPrice,
      quantity: qty
    });
    totalItems += qty;
  }

  const pricing = calculateQuotationPricing(items);

  return {
    items,
    subtotal: pricing.subtotal,
    discountRate: pricing.discountRate,
    discount: pricing.discount,
    taxAmount: pricing.taxAmount,
    grandTotal: pricing.grandTotal,
    totalItems
  };
};

/* ---------------- CART ---------------- */

export const getCart = async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user._id });
  const formatted = await formatPopulatedCart(cart);

  res.status(200).json({
    success: true,
    ...formatted,
    data: formatted
  });
};

export const syncCart = async (req, res) => {
  const rawItems = Array.isArray(req.body.items) ? req.body.items : [];
  const qtyMap = new Map();

  for (const entry of rawItems) {
    const pid = String(entry.productId || entry.id || "").trim();
    const qty = parseInt(entry.quantity, 10);
    if (!pid) continue;
    if (!Number.isInteger(qty) || qty < 1) {
      throw new AppError("Cart item quantity must be at least 1.", 400);
    }
    qtyMap.set(pid, (qtyMap.get(pid) || 0) + qty);
  }

  const pids = Array.from(qtyMap.keys());
  const [validProducts, inventories] = await Promise.all([
    Product.find({
      _id: { $in: pids },
      isActive: true,
      approvalStatus: "APPROVED"
    }).select("_id name"),
    Inventory.find({ productId: { $in: pids } })
  ]);

  const productMap = new Map(validProducts.map((p) => [String(p._id), p]));
  const invMap = new Map(inventories.map((inv) => [String(inv.productId), inv]));

  const cleanItems = [];
  for (const [pid, quantity] of qtyMap.entries()) {
    const prod = productMap.get(pid);
    if (!prod) continue;
    const availableStock = invMap.get(pid)?.availableStock ?? 0;
    if (quantity > availableStock) {
      throw new AppError(
        `Insufficient stock for "${prod.name}". Available: ${availableStock}, requested: ${quantity}.`,
        400
      );
    }
    cleanItems.push({ productId: pid, quantity });
  }

  const cart = await Cart.findOneAndUpdate(
    { userId: req.user._id },
    { $set: { items: cleanItems } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const formatted = await formatPopulatedCart(cart);
  res.status(200).json({
    success: true,
    message: "Cart synced.",
    ...formatted,
    data: formatted
  });
};

export const addCartItem = async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const qty = parseInt(quantity, 10);
  if (!Number.isInteger(qty) || qty < 1) {
    throw new AppError("Quantity must be at least 1.", 400);
  }

  const [product, inventory] = await Promise.all([
    Product.findOne({
      _id: productId,
      isActive: true,
      approvalStatus: "APPROVED"
    }),
    Inventory.findOne({ productId })
  ]);
  if (!product) {
    throw new AppError("Product not found or unavailable.", 404);
  }

  const availableStock = inventory?.availableStock ?? 0;
  let cart = await Cart.findOne({ userId: req.user._id });
  const existing = cart?.items?.find((i) => String(i.productId) === String(productId));
  const nextQty = (existing ? existing.quantity : 0) + qty;

  if (nextQty > availableStock) {
    throw new AppError(
      `Insufficient stock for "${product.name}". Available: ${availableStock}, requested total: ${nextQty}.`,
      400
    );
  }

  if (!cart) {
    cart = new Cart({ userId: req.user._id, items: [{ productId, quantity: qty }] });
  } else if (existing) {
    existing.quantity = nextQty;
  } else {
    cart.items.push({ productId, quantity: qty });
  }

  await cart.save();
  const formatted = await formatPopulatedCart(cart);

  res.status(200).json({
    success: true,
    message: "Item added to cart.",
    ...formatted,
    data: formatted
  });
};

export const updateCartItemQuantity = async (req, res) => {
  const { productId } = req.params;
  const qty = parseInt(req.body.quantity, 10);

  if (!Number.isInteger(qty) || qty < 0) {
    throw new AppError("Quantity must be a non-negative integer.", 400);
  }

  if (qty === 0) {
    const cart = await Cart.findOne({ userId: req.user._id });
    if (cart) {
      cart.items = cart.items.filter((i) => String(i.productId) !== String(productId));
      await cart.save();
    }
    const formatted = await formatPopulatedCart(cart);
    return res.status(200).json({
      success: true,
      message: "Item removed from cart.",
      ...formatted,
      data: formatted
    });
  }

  const [product, inventory] = await Promise.all([
    Product.findOne({
      _id: productId,
      isActive: true,
      approvalStatus: "APPROVED"
    }),
    Inventory.findOne({ productId })
  ]);
  if (!product) {
    throw new AppError("Product not found or unavailable.", 404);
  }

  const availableStock = inventory?.availableStock ?? 0;
  if (qty > availableStock) {
    throw new AppError(
      `Insufficient stock for "${product.name}". Available: ${availableStock}, requested: ${qty}.`,
      400
    );
  }

  let cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    cart = new Cart({ userId: req.user._id, items: [{ productId, quantity: qty }] });
  } else {
    const existing = cart.items.find((i) => String(i.productId) === String(productId));
    if (existing) existing.quantity = qty;
    else cart.items.push({ productId, quantity: qty });
  }

  await cart.save();
  const formatted = await formatPopulatedCart(cart);
  res.status(200).json({
    success: true,
    message: `Cart updated to ${qty} unit(s).`,
    ...formatted,
    data: formatted
  });
};

export const removeCartItem = async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user._id });
  if (cart) {
    cart.items = cart.items.filter((i) => String(i.productId) !== String(req.params.productId));
    await cart.save();
  }
  const formatted = await formatPopulatedCart(cart);
  res.status(200).json({
    success: true,
    message: "Item removed from cart.",
    ...formatted,
    data: formatted
  });
};

export const clearCart = async (req, res) => {
  await Cart.findOneAndUpdate(
    { userId: req.user._id },
    { $set: { items: [] } },
    { upsert: true }
  );
  res.status(200).json({
    success: true,
    message: "Cart cleared.",
    items: [],
    subtotal: 0,
    totalItems: 0
  });
};

/* ---------------- WISHLIST ---------------- */

export const getWishlist = async (req, res) => {
  const wishlist = await Wishlist.findOne({ userId: req.user._id });
  if (!wishlist || !wishlist.productIds.length) {
    return res.status(200).json({
      success: true,
      items: [],
      products: [],
      data: { products: [] }
    });
  }

  const products = await Product.find({
    _id: { $in: wishlist.productIds },
    isActive: true,
    approvalStatus: "APPROVED"
  });
  const enriched = await enrichProductsWithStock(products);

  res.status(200).json({
    success: true,
    items: enriched,
    products: enriched,
    data: { products: enriched }
  });
};

export const addToWishlist = async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findOne({
    _id: productId,
    isActive: true,
    approvalStatus: "APPROVED"
  });
  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  await Wishlist.findOneAndUpdate(
    { userId: req.user._id },
    { $addToSet: { productIds: product._id } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return getWishlist(req, res);
};

export const removeFromWishlist = async (req, res) => {
  await Wishlist.findOneAndUpdate(
    { userId: req.user._id },
    { $pull: { productIds: req.params.productId } }
  );

  return getWishlist(req, res);
};

/* ---------------- ADDRESSES ---------------- */

export const getMyAddresses = async (req, res) => {
  const addressesDocs = await Address.find({ userId: req.user._id }).sort({
    isDefault: -1,
    createdAt: -1
  });
  const addresses = addressesDocs.map((a) => a.toJSON());

  res.status(200).json({
    success: true,
    addresses,
    content: addresses,
    data: { addresses }
  });
};

export const createAddress = async (req, res) => {
  const { label = "Office", fullName, phone, street, city, state, pincode, isDefault = false } = req.body;

  if (isDefault) {
    await Address.updateMany({ userId: req.user._id }, { $set: { isDefault: false } });
  } else {
    const count = await Address.countDocuments({ userId: req.user._id });
    if (count === 0) req.body.isDefault = true;
  }

  const address = await Address.create({
    userId: req.user._id,
    label: label.trim(),
    fullName: fullName.trim(),
    phone: phone.trim(),
    street: street.trim(),
    city: city.trim(),
    state: state.trim(),
    pincode: pincode.trim(),
    isDefault: Boolean(isDefault || req.body.isDefault)
  });

  const json = address.toJSON();
  res.status(201).json({
    success: true,
    message: "Address saved successfully.",
    address: json,
    data: json
  });
};

export const updateAddress = async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, userId: req.user._id });
  if (!address) {
    throw new AppError("Address not found.", 404);
  }

  const fields = ["label", "fullName", "phone", "street", "city", "state", "pincode"];
  for (const field of fields) {
    if (typeof req.body[field] === "string" && req.body[field].trim()) {
      address[field] = req.body[field].trim();
    }
  }

  if (req.body.isDefault === true) {
    await Address.updateMany({ userId: req.user._id }, { $set: { isDefault: false } });
    address.isDefault = true;
  }

  await address.save();
  const json = address.toJSON();
  res.status(200).json({
    success: true,
    message: "Address updated.",
    address: json,
    data: json
  });
};

export const deleteAddress = async (req, res) => {
  const deleted = await Address.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!deleted) {
    throw new AppError("Address not found.", 404);
  }

  res.status(200).json({
    success: true,
    message: "Address deleted."
  });
};

/* ---------------- NOTIFICATIONS ---------------- */

export const getMyNotifications = async (req, res) => {
  const docs = await Notification.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);

  const notifications = docs.map((n) => n.toJSON());
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  res.status(200).json({
    success: true,
    unreadCount,
    notifications,
    content: notifications,
    data: { unreadCount, notifications }
  });
};

export const markNotificationRead = async (req, res) => {
  const notif = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: { isRead: true } },
    { new: true }
  );
  if (!notif) {
    throw new AppError("Notification not found.", 404);
  }

  res.status(200).json({
    success: true,
    notification: notif.toJSON()
  });
};

export const markAllNotificationsRead = async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, isRead: false }, { $set: { isRead: true } });
  res.status(200).json({
    success: true,
    message: "All notifications marked as read."
  });
};
