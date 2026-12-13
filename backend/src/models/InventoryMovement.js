import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

export const INVENTORY_MOVEMENT_TYPES = [
  "RESTOCK",
  "RESERVE",
  "RELEASE",
  "DEDUCT",
  "ADJUSTMENT"
];

const inventoryMovementSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product ID is required"],
      index: true
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
      index: true
    },
    movementType: {
      type: String,
      enum: INVENTORY_MOVEMENT_TYPES,
      required: [true, "Movement type is required"],
      uppercase: true
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Movement quantity must be at least 1"]
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ""
    }
  },
  createSchemaOptions()
);

inventoryMovementSchema.index({ productId: 1, createdAt: -1 });

const InventoryMovement = mongoose.model("InventoryMovement", inventoryMovementSchema);

export default InventoryMovement;
