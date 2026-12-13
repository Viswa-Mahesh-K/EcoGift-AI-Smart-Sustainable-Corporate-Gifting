import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const recommendedItemSchema = new mongoose.Schema(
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
    price: {
      type: Number,
      required: true,
      min: 0
    },
    reason: {
      type: String,
      trim: true,
      default: ""
    }
  },
  { _id: false }
);

const recommendationHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },
    query: {
      type: String,
      trim: true,
      default: ""
    },
    budgetPerHamper: {
      type: Number,
      min: 0,
      default: null
    },
    recipientCount: {
      type: Number,
      min: 1,
      default: 1
    },
    occasion: {
      type: String,
      trim: true,
      default: ""
    },
    sustainabilityPreference: {
      type: String,
      trim: true,
      default: ""
    },
    preferredCategories: {
      type: [String],
      default: []
    },
    source: {
      type: String,
      enum: ["GEMINI", "FALLBACK"],
      default: "GEMINI"
    },
    recommendedProducts: {
      type: [recommendedItemSchema],
      default: []
    }
  },
  createSchemaOptions()
);

const RecommendationHistory = mongoose.model(
  "RecommendationHistory",
  recommendationHistorySchema
);

export default RecommendationHistory;
