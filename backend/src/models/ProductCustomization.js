import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const productCustomizationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true
    },
    productName: {
      type: String,
      required: true,
      trim: true
    },
    basePrice: {
      type: Number,
      required: true,
      min: 0
    },
    customizationCharge: {
      type: Number,
      default: 99,
      min: 0
    },
    totalUnitPrice: {
      type: Number,
      required: true,
      min: 0
    },
    colorHex: {
      type: String,
      trim: true,
      default: "#2563eb"
    },
    customName: {
      type: String,
      trim: true,
      maxlength: 60,
      default: ""
    },
    customText: {
      type: String,
      trim: true,
      maxlength: 140,
      default: ""
    },
    uploadedImageUrl: {
      type: String,
      trim: true,
      default: ""
    },
    fontStyle: {
      type: String,
      trim: true,
      default: "MODERN"
    }
  },
  createSchemaOptions()
);

productCustomizationSchema.index({ userId: 1, createdAt: -1 });

const ProductCustomization = mongoose.model("ProductCustomization", productCustomizationSchema);

export default ProductCustomization;
