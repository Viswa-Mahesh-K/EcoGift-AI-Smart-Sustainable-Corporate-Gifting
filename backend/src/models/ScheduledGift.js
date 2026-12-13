import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

export const SCHEDULED_GIFT_STATUSES = [
  "SCHEDULED",
  "REMINDER_SENT",
  "ORDER_CREATED",
  "CANCELLED"
];

const scheduledItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const scheduledGiftSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    recipientName: { type: String, required: true, trim: true, maxlength: 120 },
    recipientEmail: { type: String, trim: true, default: "" },
    occasion: { type: String, required: true, trim: true, maxlength: 100 },
    scheduledDate: { type: Date, required: true, index: true },
    reminderDaysBefore: { type: Number, min: 0, max: 30, default: 2 },
    deliveryAddress: { type: String, required: true, trim: true, maxlength: 500 },
    giftMessage: { type: String, trim: true, maxlength: 500, default: "" },
    items: { type: [scheduledItemSchema], default: [] },
    estimatedTotal: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: SCHEDULED_GIFT_STATUSES,
      default: "SCHEDULED",
      uppercase: true,
      index: true
    },
    reminderSentAt: { type: Date, default: null },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null }
  },
  createSchemaOptions()
);

scheduledGiftSchema.index({ userId: 1, scheduledDate: 1 });

const ScheduledGift = mongoose.model("ScheduledGift", scheduledGiftSchema);

export default ScheduledGift;
