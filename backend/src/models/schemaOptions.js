/**
 * Build shared Mongoose schema options so every document exposes a string `id`
 * alongside `_id` and omits Mongoose's internal `__v` version key.
 */
export const createSchemaOptions = (extraTransform) => ({
  timestamps: true,
  versionKey: false,
  toJSON: {
    virtuals: true,
    transform: (doc, ret) => {
      ret.id = String(ret._id);
      if (typeof extraTransform === "function") {
        extraTransform(doc, ret);
      }
      return ret;
    }
  },
  toObject: {
    virtuals: true
  }
});
