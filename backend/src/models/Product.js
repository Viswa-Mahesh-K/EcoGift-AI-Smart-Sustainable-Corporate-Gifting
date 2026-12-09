import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

export const PRODUCT_APPROVAL_STATUSES = ["PENDING", "APPROVED", "REJECTED"];

const productSchema = new mongoose.Schema(
  {
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },
    sellerName: {
      type: String,
      trim: true,
      default: "EcoGifts Official"
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category is required"],
      index: true
    },
    category: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      index: true
    },
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: 160
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ""
    },
    price: {
      type: Number,
      required: [true, "Product price is required"],
      min: [0, "Price cannot be negative"]
    },
    originalPrice: {
      type: Number,
      min: [0, "Original price cannot be negative"],
      default: null
    },
    brand: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },
    rating: {
      type: Number,
      min: [0, "Rating must be between 0 and 5"],
      max: [5, "Rating must be between 0 and 5"],
      default: 4.8
    },
    reviewCount: {
      type: Number,
      min: [0, "Review count cannot be negative"],
      default: 45
    },
    imageUrl: {
      type: String,
      trim: true,
      default: ""
    },
    images: {
      type: [String],
      default: []
    },
    material: {
      type: String,
      trim: true,
      maxlength: 150,
      default: ""
    },
    sustainabilityScore: {
      type: Number,
      min: [0, "Sustainability score must be between 0 and 100"],
      max: [100, "Sustainability score must be between 0 and 100"],
      default: 80
    },
    isEcoFriendly: {
      type: Boolean,
      default: true,
      index: true
    },
    approvalStatus: {
      type: String,
      enum: PRODUCT_APPROVAL_STATUSES,
      default: "APPROVED",
      uppercase: true,
      index: true
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    approvedAt: {
      type: Date,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  createSchemaOptions((_doc, ret) => {
    const primaryImage =
      ret.imageUrl || (Array.isArray(ret.images) && ret.images[0]) || "";
    ret.image = primaryImage;
    ret.images =
      Array.isArray(ret.images) && ret.images.length > 0
        ? ret.images
        : primaryImage
          ? [primaryImage]
          : [];
    ret.ecoFriendly = ret.isEcoFriendly;
  })
);

productSchema.index({ name: "text", description: "text", material: "text", category: "text" });
productSchema.index({ price: 1, isActive: 1, approvalStatus: 1 });

const Product = mongoose.model("Product", productSchema);

export default Product;
