import { uploadImageBuffer } from "../config/cloudinary.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { Product, ProductCustomization } from "../models/index.js";

/**
 * POST /api/customizations
 * Save a 3D product customization design (color, custom name, text, and optional uploaded artwork).
 * Validates MIME type, size (via uploadSingleImage), and calculates customization charge server-side.
 */
export const createCustomization = async (req, res) => {
  const {
    productId,
    colorHex = "#2563eb",
    customName = "",
    customText = "",
    fontStyle = "MODERN",
    uploadedImageUrl = ""
  } = req.body;

  const product = await Product.findOne({
    _id: productId,
    isActive: true,
    approvalStatus: "APPROVED"
  });
  if (!product) {
    throw new AppError("Approved product not found for customization.", 404);
  }

  let resolvedUploadUrl = String(uploadedImageUrl || "").trim();
  if (req.file?.buffer) {
    const uploaded = await uploadImageBuffer(
      req.file.buffer,
      "corporate-gifting/customizations",
      req.file.mimetype
    );
    resolvedUploadUrl = uploaded.imageUrl;
  }

  const basePrice = Number(product.effectivePrice ?? product.price);
  const customizationCharge = resolvedUploadUrl ? 199 : 99;
  const totalUnitPrice = Number((basePrice + customizationCharge).toFixed(2));

  const customization = await ProductCustomization.create({
    userId: req.user._id,
    productId: product._id,
    productName: product.name,
    basePrice,
    customizationCharge,
    totalUnitPrice,
    colorHex: String(colorHex || "#2563eb").trim(),
    customName: String(customName || "").trim(),
    customText: String(customText || "").trim(),
    uploadedImageUrl: resolvedUploadUrl,
    fontStyle: String(fontStyle || "MODERN").trim().toUpperCase()
  });

  const json = customization.toJSON();
  res.status(201).json({
    success: true,
    message: "Custom product design saved!",
    customization: json,
    data: json
  });
};

export const getMyCustomizations = async (req, res) => {
  const docs = await ProductCustomization.find({ userId: req.user._id }).sort({ createdAt: -1 });
  const customizations = docs.map((c) => c.toJSON());
  res.status(200).json({
    success: true,
    customizations,
    data: { customizations }
  });
};

export const deleteCustomization = async (req, res) => {
  const deleted = await ProductCustomization.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id
  });
  if (!deleted) {
    throw new AppError("Customization design not found.", 404);
  }
  res.status(200).json({ success: true, message: "Customization design deleted." });
};
