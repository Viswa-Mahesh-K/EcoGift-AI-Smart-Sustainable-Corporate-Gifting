import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const productSchema = new mongoose.Schema(
  {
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
    imageUrl: {
      type: String,
      trim: true,
      default: ""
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
    isActive: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  createSchemaOptions((_doc, ret) => {
    // Frontend compatibility aliases
    ret.image = ret.imageUrl;
    ret.ecoFriendly = ret.isEcoFriendly;
  })
);

productSchema.index({ name: "text", description: "text", material: "text", category: "text" });
productSchema.index({ price: 1, isActive: 1 });

const Product = mongoose.model("Product", productSchema);

export default Product;
