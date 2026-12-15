import crypto from "node:crypto";
import mongoose from "mongoose";
import { AppError } from "../middleware/errorMiddleware.js";
import {
  Cart,
  GiftCustomization,
  InventoryMovement,
  Negotiation,
  Notification,
  Order,
  Product,
  ProductCustomization,
  Quotation
} from "../models/index.js";
import {
  consumeReservedStock,
  releaseReservedStock,
  reserveStockForOrder
} from "./inventoryService.js";
import { calculateQuotationPricing } from "./pricingService.js";

const CANCELLABLE_STATUSES = new Set(["PENDING", "APPROVED", "CONFIRMED", "PROCESSING", "PACKED"]);
const FULFILLED_STATUSES = new Set(["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"]);

const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
};

const assertOrderAccess = (order, user) => {
  if (user.role === "ADMIN") return;
  const ownerId = order.userId?._id ? order.userId._id : order.userId;
  if (String(ownerId) !== String(user._id)) {
    throw new AppError("Access denied. You do not have permission to view this order.", 403);
  }
};

export const parseAndValidateDeliveryDate = (rawDate) => {
  if (!rawDate) return null;
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError("Invalid delivery date provided.", 400);
  }
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const targetDay = new Date(parsed);
  targetDay.setHours(0, 0, 0, 0);
  if (targetDay < todayStart) {
    throw new AppError("Required delivery date cannot be in the past.", 400);
  }
  return parsed;
};

const formatOrderWithBuyerInfo = (orderDoc) => {
  const json = orderDoc.toJSON();
  if (orderDoc.userId && typeof orderDoc.userId === "object") {
    json.buyerName = orderDoc.userId.name || json.customerName || "";
    json.companyName = orderDoc.userId.companyName || "";
    json.buyerEmail = orderDoc.userId.email || "";
    json.buyerPhone = orderDoc.userId.phone || "";
    json.userId = String(orderDoc.userId._id);
  }
  json.orderDate = json.createdAt;
  json.placedAt = json.createdAt;
  return json;
};

/**
 * Create a bulk order strictly from an approved, valid, unconsumed quotation.
 * Atomically verifies quotation, reserves stock, and creates the order inside one transaction.
 */
export const createOrderFromQuotation = async ({
  user,
  quotationId,
  deliveryAddress,
  deliveryDate = null
}) => {
  const session = await mongoose.startSession();
  try {
    let createdOrder;

    await session.withTransaction(async () => {
      const quotation = await Quotation.findById(quotationId).session(session);
      if (!quotation) {
        throw new AppError("Quotation not found.", 404);
      }

      if (String(quotation.userId) !== String(user._id)) {
        throw new AppError("Access denied. Only the quotation owner can place an order.", 403);
      }

      if (quotation.validUntil && new Date(quotation.validUntil) < new Date()) {
        if (quotation.status !== "EXPIRED") {
          quotation.status = "EXPIRED";
          await quotation.save({ session });
        }
        throw new AppError("This quotation has expired and cannot be ordered.", 400);
      }

      if (quotation.status !== "APPROVED") {
        throw new AppError(
          `Only APPROVED quotations can be converted into an order (current status: ${quotation.status}).`,
          400
        );
      }

      const existingOrder = await Order.findOne({ quotationId: quotation._id }).session(session);
      if (existingOrder) {
        throw new AppError(
          `An order (${existingOrder.orderNumber}) has already been placed for this quotation.`,
          409
        );
      }

      const productDocs = await Product.find({
        _id: { $in: quotation.items.map((i) => i.productId) }
      }).session(session);
      const sellerMap = new Map(productDocs.map((p) => [String(p._id), p.sellerId || null]));

      const orderItems = quotation.items.map((item) => ({
        productId: item.productId,
        sellerId: sellerMap.get(String(item.productId)) || null,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice
      }));

      const validatedDeliveryDate = parseAndValidateDeliveryDate(deliveryDate);

      const [order] = await Order.create(
        [
          {
            orderNumber: generateOrderNumber(),
            quotationId: quotation._id,
            userId: user._id,
            customerName: user.name,
            deliveryAddress: String(deliveryAddress).trim(),
            deliveryDate: validatedDeliveryDate,
            items: orderItems,
            subtotal: quotation.subtotal || quotation.grandTotal,
            discount: quotation.discount || 0,
            taxAmount: quotation.taxAmount || 0,
            packagingCharge: quotation.customizationCharge || 0,
            totalAmount: quotation.grandTotal,
            paymentStatus: "PENDING",
            status: "PENDING"
          }
        ],
        { session }
      );

      await reserveStockForOrder({
        items: orderItems,
        orderId: order._id,
        session
      });

      createdOrder = order;
    });

    return createdOrder;
  } finally {
    await session.endSession();
  }
};

/**
 * Create a direct storefront order from cart items (reserves stock atomically,
 * computes bulk discounts + GST from live DB prices, clears DB Cart if present).
 */
export const createDirectOrder = async ({
  user,
  items = [],
  deliveryAddress,
  deliveryDate = null,
  paymentMethod = "RAZORPAY",
  isScheduled = false,
  occasion = "",
  recipientName = "",
  giftNote = "",
  giftCustomizationId = null
}) => {
  if (!Array.isArray(items) || !items.length) {
    throw new AppError("At least one product item is required to checkout.", 400);
  }

  const session = await mongoose.startSession();
  try {
    let createdOrder;

    await session.withTransaction(async () => {
      // Consolidate duplicate product IDs unless attached to distinct customizations
      const qtyMap = new Map();
      const customIdByProduct = new Map();
      const negIdByProduct = new Map();
      for (const entry of items) {
        const pid = String(entry.productId || entry.id || "").trim();
        const qty = parseInt(entry.quantity, 10);
        if (!mongoose.Types.ObjectId.isValid(pid)) {
          throw new AppError("Invalid product ID in checkout items.", 400);
        }
        if (!qty || qty < 1) {
          throw new AppError("Item quantity must be at least 1.", 400);
        }
        qtyMap.set(pid, (qtyMap.get(pid) || 0) + qty);
        if (entry.customizationId && mongoose.Types.ObjectId.isValid(String(entry.customizationId))) {
          customIdByProduct.set(pid, String(entry.customizationId));
        }
        if (entry.negotiationId && mongoose.Types.ObjectId.isValid(String(entry.negotiationId))) {
          negIdByProduct.set(pid, String(entry.negotiationId));
        }
      }

      const productIds = Array.from(qtyMap.keys());
      const products = await Product.find({
        _id: { $in: productIds },
        isActive: true,
        approvalStatus: "APPROVED"
      }).session(session);

      if (products.length !== productIds.length) {
        throw new AppError("One or more products are unavailable or unapproved.", 400);
      }

      const custIds = Array.from(customIdByProduct.values());
      const customDocs = custIds.length
        ? await ProductCustomization.find({ _id: { $in: custIds }, userId: user._id }).session(session)
        : [];
      const custMap = new Map(customDocs.map((c) => [String(c._id), c]));

      const negIds = Array.from(negIdByProduct.values());
      const negDocs = negIds.length
        ? await Negotiation.find({ _id: { $in: negIds }, buyerId: user._id, status: "ACCEPTED" }).session(session)
        : [];
      const negMap = new Map(negDocs.map((n) => [String(n._id), n]));
      const convertedNegIds = [];

      const productMap = new Map(products.map((p) => [String(p._id), p]));
      const orderItems = productIds.map((pid) => {
        const prod = productMap.get(pid);
        const quantity = qtyMap.get(pid);
        const nid = negIdByProduct.get(pid);
        const neg = nid ? negMap.get(nid) : null;
        let baseUnit = Number(prod.effectivePrice ?? prod.price);
        if (neg && String(neg.productId) === pid && neg.finalAgreedPrice > 0) {
          baseUnit = Number(neg.finalAgreedPrice);
          convertedNegIds.push(neg._id);
        }
        const cid = customIdByProduct.get(pid);
        const cust = cid ? custMap.get(cid) : null;
        const unitPrice = cust ? Number((baseUnit + Number(cust.customizationCharge || 0)).toFixed(2)) : baseUnit;
        return {
          productId: prod._id,
          sellerId: prod.sellerId || null,
          productName: prod.name,
          quantity,
          unitPrice,
          totalPrice: Number((unitPrice * quantity).toFixed(2)),
          customizationId: cust ? cust._id : null,
          customizationSummary: cust
            ? `${cust.colorHex}${cust.customName ? ` · Name: ${cust.customName}` : ""}${cust.customText ? ` · Note: ${cust.customText}` : ""}`
            : "",
          customImageUrl: cust?.uploadedImageUrl || ""
        };
      });

      const pricing = calculateQuotationPricing(orderItems);

      let resolvedGiftCust = null;
      let packagingCharge = 0;
      let giftCustomizationSnapshot = null;

      if (giftCustomizationId) {
        if (!mongoose.Types.ObjectId.isValid(String(giftCustomizationId))) {
          throw new AppError("Invalid giftCustomizationId format.", 400);
        }
        resolvedGiftCust = await GiftCustomization.findById(giftCustomizationId).session(session);
        if (!resolvedGiftCust) {
          throw new AppError("Gift customization record not found.", 404);
        }
        if (String(resolvedGiftCust.buyerId) !== String(user._id)) {
          throw new AppError("Access denied. You cannot attach another buyer's gift customization.", 403);
        }
        packagingCharge = Number(resolvedGiftCust.packagingCharge) || 0;
        giftCustomizationSnapshot = {
          id: String(resolvedGiftCust._id),
          boxColor: resolvedGiftCust.boxColor,
          ribbonColor: resolvedGiftCust.ribbonColor,
          wrapStyle: resolvedGiftCust.wrapStyle,
          boxSize: resolvedGiftCust.boxSize,
          occasion: resolvedGiftCust.occasion,
          recipientName: resolvedGiftCust.recipientName,
          senderName: resolvedGiftCust.senderName,
          greetingTitle: resolvedGiftCust.greetingTitle,
          greetingMessage: resolvedGiftCust.greetingMessage,
          cardStyle: resolvedGiftCust.cardStyle,
          fontStyle: resolvedGiftCust.fontStyle,
          decorations: resolvedGiftCust.decorations || [],
          surpriseReveal: resolvedGiftCust.surpriseReveal || {},
          packagingCharge,
          shareToken: resolvedGiftCust.shareToken,
          customizedAt: resolvedGiftCust.createdAt
        };
      }

      const finalTotalAmount = Number((pricing.grandTotal + packagingCharge).toFixed(2));
      const validatedDeliveryDate = parseAndValidateDeliveryDate(deliveryDate);

      const [order] = await Order.create(
        [
          {
            orderNumber: generateOrderNumber(),
            quotationId: null,
            userId: user._id,
            customerName: user.name,
            deliveryAddress: String(deliveryAddress).trim(),
            deliveryDate: validatedDeliveryDate,
            isScheduled: Boolean(isScheduled),
            occasion: String(occasion || resolvedGiftCust?.occasion || "").trim(),
            recipientName: String(recipientName || resolvedGiftCust?.recipientName || "").trim(),
            giftNote: String(giftNote || resolvedGiftCust?.greetingMessage || "").trim(),
            items: orderItems,
            subtotal: pricing.subtotal,
            discount: pricing.discount,
            taxAmount: pricing.taxAmount,
            packagingCharge,
            giftCustomizationId: resolvedGiftCust ? resolvedGiftCust._id : null,
            giftCustomizationSnapshot,
            totalAmount: finalTotalAmount,
            paymentStatus: "PENDING",
            paymentMethod: String(paymentMethod || "RAZORPAY").toUpperCase(),
            status: "PENDING"
          }
        ],
        { session }
      );

      if (resolvedGiftCust) {
        resolvedGiftCust.orderId = order._id;
        await resolvedGiftCust.save({ session });
      }

      await reserveStockForOrder({
        items: orderItems,
        orderId: order._id,
        session
      });

      if (convertedNegIds.length) {
        await Negotiation.updateMany(
          { _id: { $in: convertedNegIds } },
          { $set: { status: "CONVERTED" } },
          { session }
        );
      }

      await Cart.findOneAndUpdate(
        { userId: user._id },
        { $set: { items: [] } },
        { session }
      );

      await Notification.create(
        [
          {
            userId: user._id,
            title: "Order Created",
            message: `Order ${order.orderNumber} (₹${order.totalAmount.toFixed(2)}) has been created.`,
            type: "ORDER",
            relatedId: String(order._id)
          }
        ],
        { session }
      );

      createdOrder = order;
    });

    return createdOrder;
  } finally {
    await session.endSession();
  }
};

/**
 * List orders for the logged-in customer.
 */
export const listCustomerOrders = async (userId) => {
  const orders = await Order.find({ userId }).sort({ createdAt: -1 });
  return orders.map((o) => o.toJSON());
};

/**
 * List all orders for admin management.
 */
export const listAllOrders = async ({ status } = {}) => {
  const filter = status ? { status: String(status).toUpperCase() } : {};
  const orders = await Order.find(filter)
    .populate("userId", "name email companyName phone")
    .sort({ createdAt: -1 });
  return orders.map(formatOrderWithBuyerInfo);
};

/**
 * Retrieve a single order (owner or ADMIN).
 */
export const getOrderDetails = async ({ orderId, user }) => {
  const order = await Order.findById(orderId)
    .populate("quotationId", "quotationNumber version grandTotal")
    .populate("userId", "name email companyName phone");
  if (!order) {
    throw new AppError("Order not found.", 404);
  }

  assertOrderAccess(order, user);
  return order;
};

/**
 * Cancel an eligible order and release reserved inventory back to available stock.
 */
export const cancelCustomerOrder = async ({ orderId, user }) => {
  const session = await mongoose.startSession();
  try {
    let cancelledOrder;

    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);
      if (!order) {
        throw new AppError("Order not found.", 404);
      }

      assertOrderAccess(order, user);

      if (!CANCELLABLE_STATUSES.has(order.status)) {
        throw new AppError(
          `Orders with status "${order.status}" cannot be cancelled.`,
          400
        );
      }

      order.status = "CANCELLED";
      await order.save({ session });

      await releaseReservedStock({
        items: order.items,
        orderId: order._id,
        session
      });

      cancelledOrder = order;
    });

    return cancelledOrder;
  } finally {
    await session.endSession();
  }
};

export const updateOrderDeliveryByAdmin = async ({
  orderId,
  deliveryAddress,
  deliveryDate,
  courierName,
  trackingNumber,
  deliveryNotes
}) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError("Order not found.", 404);
  }

  if (typeof deliveryAddress === "string" && deliveryAddress.trim()) {
    order.deliveryAddress = deliveryAddress.trim();
  }
  if (deliveryDate !== undefined) {
    order.deliveryDate = deliveryDate ? new Date(deliveryDate) : null;
  }
  if (typeof courierName === "string") {
    order.courierName = courierName.trim();
  }
  if (typeof trackingNumber === "string") {
    order.trackingNumber = trackingNumber.trim();
  }
  if (typeof deliveryNotes === "string") {
    order.deliveryNotes = deliveryNotes.trim();
  }

  await order.save();
  return order;
};

/**
 * Admin updates an order's status, synchronizing reserved/deducted inventory atomically.
 */
export const updateOrderStatusByAdmin = async ({ orderId, nextStatus }) => {
  const targetStatus = String(nextStatus || "").toUpperCase();
  const session = await mongoose.startSession();

  try {
    let updatedOrder;

    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);
      if (!order) {
        throw new AppError("Order not found.", 404);
      }

      if (order.status === targetStatus) {
        updatedOrder = order;
        return;
      }

      if (order.status === "CANCELLED") {
        throw new AppError("Cancelled orders cannot be transitioned to another status.", 400);
      }
      if (order.status === "DELIVERED") {
        throw new AppError("Delivered orders are already completed.", 400);
      }

      if (targetStatus === "CANCELLED") {
        if (FULFILLED_STATUSES.has(order.status)) {
          throw new AppError("Shipped or delivered orders cannot be cancelled.", 400);
        }
        await releaseReservedStock({
          items: order.items,
          orderId: order._id,
          session
        });
      } else if (FULFILLED_STATUSES.has(targetStatus)) {
        // Deduct reserved stock once when transitioning into SHIPPED or DELIVERED
        const alreadyDeducted = await InventoryMovement.exists({
          orderId: order._id,
          movementType: "DEDUCT"
        }).session(session);

        if (!alreadyDeducted) {
          await consumeReservedStock({
            items: order.items,
            orderId: order._id,
            session
          });
        }
      }

      order.status = targetStatus;
      await order.save({ session });
      updatedOrder = order;
    });

    return updatedOrder;
  } finally {
    await session.endSession();
  }
};
