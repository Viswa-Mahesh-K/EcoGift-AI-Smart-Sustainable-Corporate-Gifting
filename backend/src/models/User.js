import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

export const USER_ROLES = ["BUYER", "SELLER", "ADMIN", "CUSTOMER"];
export const SELLER_APPROVAL_STATUSES = ["NOT_APPLICABLE", "PENDING", "APPROVED", "REJECTED"];

const payoutDetailsSchema = new mongoose.Schema(
  {
    accountHolderName: { type: String, trim: true, default: "" },
    upiId: { type: String, trim: true, default: "" },
    bankName: { type: String, trim: true, default: "" },
    bankAccountLast4: { type: String, trim: true, maxlength: 4, default: "" },
    ifscCode: { type: String, trim: true, uppercase: true, default: "" }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      default: null,
      index: true
    },
    companyName: {
      type: String,
      trim: true,
      default: ""
    },
    companyAddress: {
      type: String,
      trim: true,
      maxlength: 400,
      default: ""
    },
    businessName: {
      type: String,
      trim: true,
      default: ""
    },
    businessAddress: {
      type: String,
      trim: true,
      maxlength: 400,
      default: ""
    },
    productCategory: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ""
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 20,
      default: ""
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: 120
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please provide a valid email address"]
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 6,
      select: false
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: "BUYER",
      uppercase: true,
      index: true
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 25,
      default: ""
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    sellerStatus: {
      type: String,
      enum: SELLER_APPROVAL_STATUSES,
      default: "APPROVED",
      uppercase: true,
      index: true
    },
    sellerRejectionReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    sellerApprovedAt: {
      type: Date,
      default: null
    },
    payoutDetails: {
      type: payoutDetailsSchema,
      default: () => ({})
    }
  },
  createSchemaOptions((_doc, ret) => {
    delete ret.password;
    if (ret.role === "CUSTOMER") {
      ret.role = "BUYER";
    }
  })
);

const User = mongoose.model("User", userSchema);

export default User;
