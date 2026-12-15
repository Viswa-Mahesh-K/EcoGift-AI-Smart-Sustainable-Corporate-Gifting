import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

export const ORDER_STATUSES = [
  "PENDING",
  "APPROVED",
  "CONFIRMED",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED"
];

export const PAYMENT_STATUSES = ["PENDING", "PAID", "FAILED", "REFUNDED"];

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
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
    },
    customizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProductCustomization",
      default: null
    },
    customizationSummary: {
      type: String,
      trim: true,
      default: ""
    },
    customImageUrl: {
      type: String,
      trim: true,
      default: ""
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
      default: null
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
    courierName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ""
    },
    trackingNumber: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ""
    },
    deliveryNotes: {
      type: String,
      trim: true,
      maxlength: 400,
      default: ""
    },
    isScheduled: {
      type: Boolean,
      default: false
    },
    occasion: {
      type: String,
      trim: true,
      default: ""
    },
    recipientName: {
      type: String,
      trim: true,
      default: ""
    },
    giftNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "Order must contain at least one item"
      }
    },
    subtotal: {
      type: Number,
      min: 0,
      default: 0
    },
    discount: {
      type: Number,
      min: 0,
      default: 0
    },
    taxAmount: {
      type: Number,
      min: 0,
      default: 0
    },
    packagingCharge: {
      type: Number,
      min: 0,
      default: 0
    },
    giftCustomizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GiftCustomization",
      default: null
    },
    giftCustomizationSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [0, "Total amount cannot be negative"]
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "PENDING",
      uppercase: true,
      index: true
    },
    paymentMethod: {
      type: String,
      enum: ["RAZORPAY", "INVOICE", "SANDBOX"],
      default: "RAZORPAY",
      uppercase: true
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null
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
    ret.customerId = ret.userId ? String(ret.userId) : undefined;
    ret.orderDate = ret.createdAt;
    ret.quantity = Array.isArray(ret.items)
      ? ret.items.reduce((sum, item) => sum + (item.quantity || 0), 0)
      : 0;
  })
);

// Prevent duplicate orders from the same quotation while allowing direct cart orders (quotationId: null)
orderSchema.index(
  { quotationId: 1 },
  { unique: true, partialFilterExpression: { quotationId: { $type: "objectId" } } }
);
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ "items.sellerId": 1, createdAt: -1 });

const Order = mongoose.model("Order", orderSchema);

export default Order;
