import crypto from "node:crypto";
import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

export const WRAP_STYLES = [
  "Classic",
  "Luxury",
  "Minimal",
  "Floral",
  "Celebration",
  "Premium"
];

export const BOX_SIZES = ["SMALL", "MEDIUM", "LARGE"];
export const CARD_STYLES = ["ELEGANT", "BOTANICAL", "MODERN", "FESTIVE", "MINIMAL"];
export const FONT_STYLES = ["SERIF", "SCRIPT", "MODERN"];
export const DECORATION_TYPES = ["Flowers", "Hearts", "Stars", "Confetti", "Leaves", "Occasion"];

const productSnapshotSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true, trim: true },
    category: { type: String, default: "Gift" },
    unitPrice: { type: Number, default: 0 },
    quantity: { type: Number, default: 1, min: 1 },
    imageUrl: { type: String, default: "" }
  },
  { _id: false }
);

const giftCustomizationSchema = new mongoose.Schema(
  {
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    productIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    productSnapshots: {
      type: [productSnapshotSchema],
      default: []
    },
    hamperId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hamper",
      default: null
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
      index: true
    },
    designName: { type: String, trim: true, maxlength: 120, default: "Personalized Gift Box" },
    saveToLibrary: { type: Boolean, default: false, index: true },
    boxColor: { type: String, trim: true, default: "#1e1b4b" },
    ribbonColor: { type: String, trim: true, default: "#f97316" },
    wrapStyle: {
      type: String,
      enum: WRAP_STYLES,
      default: "Classic"
    },
    boxSize: {
      type: String,
      enum: BOX_SIZES,
      default: "MEDIUM",
      uppercase: true
    },
    occasion: { type: String, trim: true, maxlength: 80, default: "Custom Occasion" },
    recipientName: { type: String, trim: true, maxlength: 80, default: "" },
    senderName: { type: String, trim: true, maxlength: 80, default: "" },
    greetingTitle: { type: String, trim: true, maxlength: 80, default: "A Special Gift For You" },
    greetingMessage: { type: String, trim: true, maxlength: 400, default: "" },
    cardStyle: {
      type: String,
      enum: CARD_STYLES,
      default: "ELEGANT",
      uppercase: true
    },
    fontStyle: {
      type: String,
      enum: FONT_STYLES,
      default: "SERIF",
      uppercase: true
    },
    decorations: {
      type: [String],
      default: []
    },
    surpriseReveal: {
      enabled: { type: Boolean, default: false },
      teaserMessage: { type: String, trim: true, maxlength: 200, default: "Something sustainable and special awaits inside!" },
      revealDate: { type: Date, default: null }
    },
    packagingCharge: {
      type: Number,
      min: 0,
      default: 99
    },
    shareToken: {
      type: String,
      trim: true,
      unique: true,
      default: () => crypto.randomBytes(10).toString("hex")
    }
  },
  createSchemaOptions()
);

giftCustomizationSchema.index({ buyerId: 1, createdAt: -1 });

const GiftCustomization = mongoose.model("GiftCustomization", giftCustomizationSchema);

export default GiftCustomization;
