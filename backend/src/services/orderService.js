import crypto from "node:crypto";
import mongoose from "mongoose";
import { AppError } from "../middleware/errorMiddleware.js";
import { InventoryMovement, Order, Quotation } from "../models/index.js";
import {
  consumeReservedStock,
  releaseReservedStock,
  reserveStockForOrder
} from "./inventoryService.js";

const CANCELLABLE_STATUSES = new Set(["PENDING", "APPROVED", "CONFIRMED"]);
const FULFILLED_STATUSES = new Set(["SHIPPED", "DELIVERED"]);

const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
};

const assertOrderAccess = (order, user) => {
  if (user.role === "ADMIN") return;
  if (String(order.userId) !== String(user._id)) {
    throw new AppError("Access denied. You do not have permission to view this order.", 403);
  }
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

      const orderItems = quotation.items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice
      }));

      const [order] = await Order.create(
        [
          {
            orderNumber: generateOrderNumber(),
            quotationId: quotation._id,
            userId: user._id,
            customerName: user.name,
            deliveryAddress: String(deliveryAddress).trim(),
            deliveryDate: deliveryDate ? new Date(deliveryDate) : null,
            items: orderItems,
            totalAmount: quotation.grandTotal,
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
  const orders = await Order.find(filter).sort({ createdAt: -1 });
  return orders.map((o) => o.toJSON());
};

/**
 * Retrieve a single order (owner or ADMIN).
 */
export const getOrderDetails = async ({ orderId, user }) => {
  const order = await Order.findById(orderId).populate("quotationId", "quotationNumber version grandTotal");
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
