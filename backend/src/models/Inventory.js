import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const inventorySchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product ID is required"],
      unique: true
    },
    availableStock: {
      type: Number,
      required: true,
      min: [0, "Available stock cannot be negative"],
      default: 0
    },
    reservedStock: {
      type: Number,
      required: true,
      min: [0, "Reserved stock cannot be negative"],
      default: 0
    },
    reorderLevel: {
      type: Number,
      required: true,
      min: [0, "Reorder level cannot be negative"],
      default: 10
    }
  },
  createSchemaOptions()
);

inventorySchema.index({ availableStock: 1, reorderLevel: 1 });

const Inventory = mongoose.model("Inventory", inventorySchema);

export default Inventory;
