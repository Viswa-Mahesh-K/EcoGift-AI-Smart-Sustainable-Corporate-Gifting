import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const wishlistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },
    productIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product"
      }
    ]
  },
  createSchemaOptions()
);

const Wishlist = mongoose.model("Wishlist", wishlistSchema);

export default Wishlist;
