import { v2 as cloudinary } from "cloudinary";
import multer from "multer";
import { AppError } from "../middleware/errorMiddleware.js";

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif"
]);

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
 * Upload an in-memory image buffer to Cloudinary and return secure URL + publicId.
 */
export const uploadImageBuffer = (buffer, folder = "corporate-gifting/products") => {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.",
      503
    );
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
          publicId: result.public_id
        });
      }
    );

    uploadStream.end(buffer);
  });
};

export default cloudinary;
