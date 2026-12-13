import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const giftMemorySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    recipientName: { type: String, required: true, trim: true, maxlength: 120 },
    occasion: { type: String, required: true, trim: true, maxlength: 100 },
    giftDate: { type: Date, required: true, default: Date.now },
    personalMessage: { type: String, trim: true, maxlength: 1000, default: "" },
    photoUrls: { type: [String], default: [] },
    itemsSummary: { type: [String], default: [] },
    isPublicShared: { type: Boolean, default: false },
    shareToken: { type: String, trim: true, default: null }
  },
  createSchemaOptions()
);

giftMemorySchema.index({ userId: 1, giftDate: -1 });
giftMemorySchema.index(
  { shareToken: 1 },
  { unique: true, partialFilterExpression: { shareToken: { $type: "string", $gt: "" } } }
);

const GiftMemory = mongoose.model("GiftMemory", giftMemorySchema);

export default GiftMemory;
