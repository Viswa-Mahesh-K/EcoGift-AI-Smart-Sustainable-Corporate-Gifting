import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

export const QUOTATION_STATUSES = [
  "DRAFT",
  "PENDING",
  "SENT",
  "APPROVED",
  "REJECTED",
  "REVISION_REQUESTED",
  "EXPIRED"
];

const quotationItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },
    productName: {
      type: String,
      required: true,
      trim: true
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, "Quantity must be at least 1"]
    },
    unitPrice: {
      type: Number,
      required: true,
      min: [0, "Unit price cannot be negative"]
    },
    totalPrice: {
      type: Number,
      required: true,
      min: [0, "Total price cannot be negative"]
    }
  },
  { _id: false }
);

const quotationSchema = new mongoose.Schema(
  {
    quotationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    version: {
      type: Number,
      default: 1,
      min: 1
    },
    parentQuotationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quotation",
      default: null
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      default: null
    },
    hamperId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hamper",
      default: null,
      index: true
    },
    items: {
      type: [quotationItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "Quotation must contain at least one item"
      }
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0
    },
    customizationCharge: {
      type: Number,
      min: 0,
      default: 0
    },
    deliveryCharge: {
      type: Number,
      min: 0,
      default: 0
    },
    customizationNotes: {
      type: String,
      trim: true,
      default: ""
    },
    discount: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    taxAmount: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    grandTotal: {
      type: Number,
      required: true,
      min: 0
    },
    status: {
      type: String,
      enum: QUOTATION_STATUSES,
      default: "SENT",
      uppercase: true,
      index: true
    },
    revisionNotes: {
      type: String,
      trim: true,
      default: ""
    },
    termsAndConditions: {
      type: String,
      trim: true,
      default: "Valid for 15 days. Prices include sustainable packaging. Bulk order begins after quotation approval."
    },
    validUntil: {
      type: Date,
      required: true
    },
    approvedAt: {
      type: Date,
      default: null
    }
  },
  createSchemaOptions((_doc, ret) => {
    // Frontend compatibility alias (Quotation.jsx)
    ret.totalAmount = ret.grandTotal;
  })
);

quotationSchema.index({ userId: 1, createdAt: -1 });

const Quotation = mongoose.model("Quotation", quotationSchema);

export default Quotation;
