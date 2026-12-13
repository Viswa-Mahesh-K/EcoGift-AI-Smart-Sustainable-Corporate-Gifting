import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

export const GATEWAY_PAYMENT_STATUSES = [
  "CREATED",
  "PAID",
  "FAILED",
  "CANCELLED",
  "REFUNDED"
];

const paymentSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    gateway: {
      type: String,
      enum: ["RAZORPAY", "SANDBOX"],
      default: "RAZORPAY"
    },
    razorpayOrderId: {
      type: String,
      trim: true,
      default: null
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      default: null
    },
    razorpaySignature: {
      type: String,
      trim: true,
      default: null,
      select: false
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      default: "INR",
      uppercase: true
    },
    method: {
      type: String,
      trim: true,
      default: ""
    },
    status: {
      type: String,
      enum: GATEWAY_PAYMENT_STATUSES,
      default: "CREATED",
      uppercase: true,
      index: true
    },
    failureReason: {
      type: String,
      trim: true,
      default: ""
    },
    paidAt: {
      type: Date,
      default: null
    },
    refundId: {
      type: String,
      trim: true,
      default: ""
    },
    refundAmount: {
      type: Number,
      min: 0,
      default: 0
    },
    refundedAt: {
      type: Date,
      default: null
    }
  },
  createSchemaOptions()
);

paymentSchema.index(
  { razorpayOrderId: 1 },
  { unique: true, partialFilterExpression: { razorpayOrderId: { $type: "string", $gt: "" } } }
);
paymentSchema.index(
  { razorpayPaymentId: 1 },
  { unique: true, partialFilterExpression: { razorpayPaymentId: { $type: "string", $gt: "" } } }
);

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
