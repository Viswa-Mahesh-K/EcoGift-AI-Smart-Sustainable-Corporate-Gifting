import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

export const EARNING_PAYOUT_STATUSES = ["PENDING", "REQUESTED", "PAID"];

const sellerEarningSchema = new mongoose.Schema(
  {
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null
    },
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
      min: 1
    },
    grossAmount: {
      type: Number,
      required: true,
      min: 0
    },
    commissionRate: {
      type: Number,
      required: true,
      min: 0,
      max: 1
    },
    commissionAmount: {
      type: Number,
      required: true,
      min: 0
    },
    netEarning: {
      type: Number,
      required: true,
      min: 0
    },
    payoutStatus: {
      type: String,
      enum: EARNING_PAYOUT_STATUSES,
      default: "PENDING",
      uppercase: true,
      index: true
    },
    payoutId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payout",
      default: null
    }
  },
  createSchemaOptions()
);

// Prevent duplicate earnings for the same order item
sellerEarningSchema.index({ orderId: 1, productId: 1 }, { unique: true });

const SellerEarning = mongoose.model("SellerEarning", sellerEarningSchema);

export default SellerEarning;
