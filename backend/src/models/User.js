import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

export const USER_ROLES = ["CUSTOMER", "ADMIN"];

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
      default: "CUSTOMER",
      uppercase: true,
      index: true
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 25,
      default: ""
    }
  },
  createSchemaOptions((_doc, ret) => {
    delete ret.password;
  })
);

const User = mongoose.model("User", userSchema);

export default User;
