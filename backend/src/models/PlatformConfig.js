import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const platformConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "default",
      unique: true
    },
    commissionRate: {
      type: Number,
      required: true,
      min: [0, "Commission rate cannot be negative"],
      max: [0.5, "Commission rate cannot exceed 50%"],
      default: Number(process.env.PLATFORM_COMMISSION_RATE) || 0.1
    },
    gstRate: {
      type: Number,
      required: true,
      min: 0,
      max: 0.5,
      default: Number(process.env.GST_RATE) || 0.18
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  createSchemaOptions()
);

const PlatformConfig = mongoose.model("PlatformConfig", platformConfigSchema);

export default PlatformConfig;
