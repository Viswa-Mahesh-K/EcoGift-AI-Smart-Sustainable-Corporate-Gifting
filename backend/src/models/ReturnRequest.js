import crypto from "node:crypto";
import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

export const RETURN_STATUSES = [
  "REQUESTED",
  "SELLER_REVIEWED",
  "APPROVED",
  "REJECTED",
  "REPLACEMENT_DISPATCHED",
  "REFUND_PROCESSED"
];

export const RETURN_REASONS = [
  "DAMAGED",
  "WRONG_ITEM",
  "QUALITY_ISSUE",
  "MISSING_PARTS",
  "NOT_AS_DESCRIBED",
  "OTHER"
];

const returnRequestSchema = new mongoose.Schema(
  {
    returnNumber: {
      type: String,
      required: true,
      unique: true,
      default: () => `RET-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true
    },
    orderNumber: { type: String, required: true },
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },
    productName: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    itemTotalAmount: { type: Number, required: true, min: 0 },
    reason: {
      type: String,
      enum: RETURN_REASONS,
      required: true,
      uppercase: true
    },
    description: {
      type: String,
      required: [true, "Problem description is required"],
      trim: true,
      maxlength: 1000
    },
    evidenceImages: {
      type: [String],
      default: []
    },
    aiCategory: { type: String, trim: true, default: "GENERAL_INSPECTION" },
    aiSuggestedResolution: {
      type: String,
      enum: ["REPLACEMENT", "REFUND", "MANUAL_REVIEW"],
      default: "MANUAL_REVIEW"
    },
    aiEligibilityNote: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: RETURN_STATUSES,
      default: "REQUESTED",
      uppercase: true,
      index: true
    },
    sellerNote: { type: String, trim: true, default: "" },
    adminNote: { type: String, trim: true, default: "" },
    resolutionType: {
      type: String,
      enum: ["PENDING", "REPLACEMENT", "REFUND", "REJECTED"],
      default: "PENDING"
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    processedAt: { type: Date, default: null }
  },
  createSchemaOptions()
);

returnRequestSchema.index({ buyerId: 1, createdAt: -1 });
returnRequestSchema.index({ sellerId: 1, createdAt: -1 });

const ReturnRequest = mongoose.model("ReturnRequest", returnRequestSchema);

export default ReturnRequest;
