import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

export const NEGOTIATION_STATUSES = [
  "PENDING_SELLER",
  "COUNTERED",
  "ACCEPTED",
  "REJECTED",
  "EXPIRED",
  "CONVERTED"
];

const historyEntrySchema = new mongoose.Schema(
  {
    actorRole: { type: String, enum: ["BUYER", "SELLER", "SYSTEM"], required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    action: { type: String, required: true },
    amount: { type: Number, default: null },
    note: { type: String, trim: true, default: "" },
    timestamp: { type: Date, default: Date.now }
  },
  { _id: false }
);

const negotiationSchema = new mongoose.Schema(
  {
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
      required: true,
      index: true
    },
    productName: { type: String, required: true, trim: true },
    originalUnitPrice: { type: Number, required: true, min: 0 },
    minAcceptablePrice: { type: Number, default: null },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    buyerOfferPrice: { type: Number, required: true, min: 1 },
    sellerCounterPrice: { type: Number, default: null },
    finalAgreedPrice: { type: Number, default: null },
    status: {
      type: String,
      enum: NEGOTIATION_STATUSES,
      default: "PENDING_SELLER",
      uppercase: true,
      index: true
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    },
    history: {
      type: [historyEntrySchema],
      default: []
    }
  },
  createSchemaOptions()
);

negotiationSchema.index({ buyerId: 1, createdAt: -1 });
negotiationSchema.index({ sellerId: 1, createdAt: -1 });

const Negotiation = mongoose.model("Negotiation", negotiationSchema);

export default Negotiation;
