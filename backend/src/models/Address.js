import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const addressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    label: {
      type: String,
      trim: true,
      default: "Office"
    },
    fullName: {
      type: String,
      required: [true, "Recipient name is required"],
      trim: true
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true
    },
    street: {
      type: String,
      required: [true, "Street address is required"],
      trim: true
    },
    city: {
      type: String,
      required: [true, "City is required"],
      trim: true
    },
    state: {
      type: String,
      required: [true, "State is required"],
      trim: true
    },
    pincode: {
      type: String,
      required: [true, "Pincode is required"],
      trim: true
    },
    isDefault: {
      type: Boolean,
      default: false
    }
  },
  createSchemaOptions()
);

const Address = mongoose.model("Address", addressSchema);

export default Address;
