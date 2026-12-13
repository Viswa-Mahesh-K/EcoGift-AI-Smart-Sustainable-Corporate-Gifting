import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

export const PAYOUT_STATUSES = ["REQUESTED", "PAID", "REJECTED"];

const payoutSchema = new mongoose.Schema(
  {
    payoutNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    earningIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SellerEarning"
      }
    ],
    amount: {
      type: Number,
      required: true,
      min: [1, "Payout amount must be positive"]
    },
    status: {
      type: String,
      enum: PAYOUT_STATUSES,
      default: "REQUESTED",
      uppercase: true,
      index: true
    },
    paymentMode: {
      type: String,
      enum: ["BANK_TRANSFER", "UPI", "NEFT", "IMPS", "RTGS"],
      default: "BANK_TRANSFER",
      uppercase: true
    },
    transferReference: {
      type: String,
      trim: true,
      default: ""
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    paidAt: {
      type: Date,
      default: null
    }
  },
  createSchemaOptions()
);

const Payout = mongoose.model("Payout", payoutSchema);

export default Payout;
