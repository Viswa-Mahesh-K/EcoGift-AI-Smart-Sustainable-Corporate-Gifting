import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const companySchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
      maxlength: 150
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 20,
      default: ""
    },
    address: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: ""
    },
    contactPhone: {
      type: String,
      trim: true,
      maxlength: 25,
      default: ""
    }
  },
  createSchemaOptions()
);

companySchema.index({ companyName: 1 });
companySchema.index(
  { gstin: 1 },
  { unique: true, partialFilterExpression: { gstin: { $type: "string", $gt: "" } } }
);

const Company = mongoose.model("Company", companySchema);

export default Company;
