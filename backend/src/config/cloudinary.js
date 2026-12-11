import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import multer from "multer";
import { AppError } from "../middleware/errorMiddleware.js";

const MIME_EXTENSION_MAP = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif"
};
const ALLOWED_IMAGE_MIME_TYPES = new Set(Object.keys(MIME_EXTENSION_MAP));

/**
 * Check whether Cloudinary credentials are configured in environment variables.
 */
export const isCloudinaryConfigured = () => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
};

const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
};

/**
 * Multer memory upload handler (max 5 MB, image files only).
 */
const imageUploadMulter = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      return callback(null, true);
    }
    return callback(new AppError("Only JPEG, PNG, WEBP, or GIF image files are allowed.", 400));
  }
});

export const uploadSingleImage = imageUploadMulter.single("image");
export const uploadMultipleImages = imageUploadMulter.fields([
  { name: "image", maxCount: 1 },
  { name: "images", maxCount: 6 }
]);

/**
 * Upload an in-memory image buffer to Cloudinary when configured, or fall back to validated
 * local disk storage under backend/uploads/ so uploads remain functional in dev/offline environments.
 */
export const uploadImageBuffer = async (
  buffer,
  folder = "corporate-gifting/products",
  mimetype = "image/png"
) => {
  if (!isCloudinaryConfigured()) {
    const safeSubdir = String(folder).replace(/[^a-zA-Z0-9/_-]/g, "").replace(/\.\./g, "") || "general";
    const ext = MIME_EXTENSION_MAP[mimetype] || ".png";
    const fileName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
    const uploadsRoot = path.resolve(process.cwd(), "uploads", safeSubdir);
    await fs.mkdir(uploadsRoot, { recursive: true });
    await fs.writeFile(path.join(uploadsRoot, fileName), buffer);

    return {
      imageUrl: `/uploads/${safeSubdir}/${fileName}`,
      publicId: `local:${safeSubdir}/${fileName}`,
      storage: "LOCAL_FALLBACK"
    };
  }

  configureCloudinary();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image"
      },
      (error, result) => {
        if (error) {
          return reject(new AppError(`Cloudinary upload failed: ${error.message}`, 502));
        }
        return resolve({
          imageUrl: result.secure_url,
          publicId: result.public_id,
          storage: "CLOUDINARY"
        });
      }
    );

    uploadStream.end(buffer);
  });
};

export default cloudinary;
