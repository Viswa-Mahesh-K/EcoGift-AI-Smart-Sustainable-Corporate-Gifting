import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    type: {
      type: String,
      enum: ["ORDER", "PAYMENT", "PRODUCT_APPROVAL", "PAYOUT", "SYSTEM"],
      default: "SYSTEM",
      uppercase: true
    },
    isRead: {
      type: Boolean,
      default: false
    },
    relatedId: {
      type: String,
      default: ""
    }
  },
  createSchemaOptions()
);

notificationSchema.index({ userId: 1, createdAt: -1 });

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
