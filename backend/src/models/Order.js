import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

export const ORDER_STATUSES = [
  "PENDING",
  "APPROVED",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED"
];

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },
    productName: {
      type: String,
      required: true,
      trim: true
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, "Quantity must be at least 1"]
    },
    unitPrice: {
      type: Number,
      required: true,
      min: [0, "Unit price cannot be negative"]
    },
    totalPrice: {
      type: Number,
      required: true,
      min: [0, "Total price cannot be negative"]
    }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    quotationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quotation",
      required: [true, "Approved quotation ID is required"],
      unique: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    customerName: {
      type: String,
      trim: true,
      default: ""
    },
    deliveryAddress: {
      type: String,
      required: [true, "Delivery address is required"],
      trim: true,
      maxlength: 500
    },
    deliveryDate: {
      type: Date,
      default: null
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "Order must contain at least one item"
      }
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [0, "Total amount cannot be negative"]
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "PENDING",
      uppercase: true,
      index: true
    }
  },
  createSchemaOptions((_doc, ret) => {
    // Frontend compatibility fields (MyOrders.jsx, Manageorders.jsx, AdminDashboard.jsx)
    ret.customerId = ret.userId ? String(ret.userId) : undefined;
    ret.orderDate = ret.createdAt;
    ret.quantity = Array.isArray(ret.items)
      ? ret.items.reduce((sum, item) => sum + (item.quantity || 0), 0)
      : 0;
  })
);

orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });

const Order = mongoose.model("Order", orderSchema);

export default Order;
