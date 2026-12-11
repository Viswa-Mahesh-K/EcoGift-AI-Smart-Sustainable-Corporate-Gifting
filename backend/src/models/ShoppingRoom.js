import crypto from "node:crypto";
import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const roomItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, default: "" },
    quantity: { type: Number, min: 1, default: 1 },
    wishlistOnly: { type: Boolean, default: false },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    addedByName: { type: String, default: "Member" },
    votes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }]
  },
  { _id: false }
);

const participantSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    email: { type: String, default: "" },
    joinedAt: { type: Date, default: Date.now },
    splitAmountPaid: { type: Number, default: 0 }
  },
  { _id: false }
);

const shoppingRoomSchema = new mongoose.Schema(
  {
    roomCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      default: () => crypto.randomBytes(3).toString("hex").toUpperCase()
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ownerName: { type: String, required: true },
    isLocked: { type: Boolean, default: false },
    status: { type: String, enum: ["OPEN", "CHECKED_OUT", "CLOSED"], default: "OPEN", uppercase: true },
    participants: { type: [participantSchema], default: [] },
    items: { type: [roomItemSchema], default: [] },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null }
  },
  createSchemaOptions()
);

const ShoppingRoom = mongoose.model("ShoppingRoom", shoppingRoomSchema);

export default ShoppingRoom;
