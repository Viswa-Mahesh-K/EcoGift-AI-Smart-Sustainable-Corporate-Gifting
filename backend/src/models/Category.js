import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      unique: true,
      trim: true,
      maxlength: 100
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    }
  },
  createSchemaOptions()
);

const Category = mongoose.model("Category", categorySchema);

export default Category;
