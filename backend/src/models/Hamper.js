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
