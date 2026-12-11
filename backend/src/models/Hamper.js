import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

export const HAMPER_STATUSES = ["DRAFT", "SAVED", "QUOTED"];

const hamperItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product ID is required"]
    },
    productName: {
      type: String,
      required: true,
      trim: true
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"]
    },
    unitPrice: {
      type: Number,
      required: [true, "Unit price is required"],
      min: [0, "Unit price cannot be negative"]
    }
  },
  { _id: false }
);

const hamperSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
      index: true
    },
    hamperName: {
      type: String,
      required: [true, "Hamper name is required"],
      trim: true,
      maxlength: 150
    },
    items: {
      type: [hamperItemSchema],
      default: []
    },
    totalPrice: {
      type: Number,
      required: true,
      min: [0, "Total price cannot be negative"],
      default: 0
    },
    wrapStyle: {
      type: String,
      enum: [
        "ECO_KRAFT",
        "ROYAL_NAVY",
        "VELVET_PURPLE",
        "GOLD_CELEBRATION",
        "Classic",
        "Luxury",
        "Minimal",
        "Floral",
        "Celebration",
        "Premium"
      ],
      default: "ECO_KRAFT"
    },
    boxColor: {
      type: String,
      trim: true,
      default: "#1e1b4b"
    },
    ribbonColor: {
      type: String,
      trim: true,
      default: "#f97316"
    },
    boxSize: {
      type: String,
      enum: ["SMALL", "MEDIUM", "LARGE"],
      default: "MEDIUM",
      uppercase: true
    },
    greetingTitle: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "A Special Gift For You"
    },
    greetingCardMessage: {
      type: String,
      trim: true,
      maxlength: 400,
      default: ""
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
    senderName: {
      type: String,
      trim: true,
      default: ""
    },
    cardStyle: {
      type: String,
      enum: ["ELEGANT", "BOTANICAL", "MODERN", "FESTIVE", "MINIMAL"],
      default: "ELEGANT"
    },
    fontStyle: {
      type: String,
      enum: ["SERIF", "SCRIPT", "MODERN"],
      default: "SERIF"
    },
    decorations: {
      type: [String],
      default: []
    },
    customizationCharge: {
      type: Number,
      min: 0,
      default: 0
    },
    shippingCharge: {
      type: Number,
      min: 0,
      default: 0
    },
    emotionScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null
    },
    status: {
      type: String,
      enum: HAMPER_STATUSES,
      default: "SAVED",
      uppercase: true
    }
  },
  createSchemaOptions((_doc, ret) => {
    // Frontend compatibility aliases (MyHamper.jsx)
    ret.name = ret.hamperName;
    ret.totalAmount = ret.totalPrice;
  })
);

hamperSchema.index({ userId: 1, createdAt: -1 });

const Hamper = mongoose.model("Hamper", hamperSchema);

export default Hamper;
