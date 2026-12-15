import mongoose from "mongoose";
import { uploadImageBuffer } from "../config/cloudinary.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { Category, Inventory, Order, Product, Quotation } from "../models/index.js";
import {
  createInitialInventory,
  setProductAvailableStock
} from "../services/inventoryService.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Batch-load Inventory documents for a list of Product documents (avoids N+1 queries).
 */
export const enrichProductsWithStock = async (products) => {
  if (!products.length) return [];

  const productIds = products.map((p) => p._id);
  const inventories = await Inventory.find({ productId: { $in: productIds } });
  const invMap = new Map(inventories.map((inv) => [String(inv.productId), inv]));

  return products.map((productDoc) => {
    const json = productDoc.toJSON();
    const inv = invMap.get(String(productDoc._id));
    json.availableStock = inv ? inv.availableStock : 0;
    json.reservedStock = inv ? inv.reservedStock : 0;
    json.reorderLevel = inv ? inv.reorderLevel : 15;
    json.stock = json.availableStock; // Frontend compatibility (ManageProducts, ProductDetails)
    return json;
  });
};

/**
 * Resolve category by categoryId or category name (auto-creates category if name is new).
 */
const resolveCategory = async ({ categoryId, categoryName, session = null }) => {
  if (categoryId) {
    const byId = await Category.findById(categoryId).session(session);
    if (!byId) {
      throw new AppError("Selected category does not exist.", 400);
    }
    return byId;
  }

  const trimmed = (categoryName || "").trim();
  if (!trimmed) {
    throw new AppError("Category or categoryId is required.", 400);
  }

  let byName = await Category.findOne({
    name: new RegExp(`^${escapeRegex(trimmed)}$`, "i")
  }).session(session);

  if (!byName) {
    const [created] = await Category.create([{ name: trimmed }], { session });
    byName = created;
  }

  return byName;
};

const normalizeImageUrlList = (rawImages, fallbackUrl = "") => {
  const candidates = [];
  const pushVal = (v) => {
    if (typeof v === "string") {
      const trimmed = v.trim();
      if (trimmed) candidates.push(trimmed);
    }
  };

  if (fallbackUrl) pushVal(fallbackUrl);

  if (Array.isArray(rawImages)) {
    rawImages.forEach(pushVal);
  } else if (typeof rawImages === "string" && rawImages.trim()) {
    try {
      const parsed = JSON.parse(rawImages);
      if (Array.isArray(parsed)) parsed.forEach(pushVal);
      else rawImages.split(",").forEach(pushVal);
    } catch {
      rawImages.split(",").forEach(pushVal);
    }
  }

  return Array.from(new Set(candidates));
};

const collectUploadedImages = async (req) => {
  const uploadedUrls = [];
  const files = [];

  if (req.file?.buffer) files.push(req.file);
  if (Array.isArray(req.files?.image)) {
    req.files.image.forEach((f) => f?.buffer && files.push(f));
  }
  if (Array.isArray(req.files?.images)) {
    req.files.images.forEach((f) => f?.buffer && files.push(f));
  }

  for (const file of files) {
    const uploaded = await uploadImageBuffer(
      file.buffer,
      "corporate-gifting/products",
      file.mimetype
    );
    if (uploaded?.imageUrl) uploadedUrls.push(uploaded.imageUrl);
  }

  return uploadedUrls;
};

const parseStringArrayField = (val) => {
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  if (typeof val === "string" && val.trim()) {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
    } catch {
      // comma fallback
    }
    return val.split(",").map((v) => v.trim()).filter(Boolean);
  }
  return [];
};

const assertProductMutationAccess = (product, user) => {
  if (user.role === "ADMIN") return;
  if (user.role === "SELLER" && product.sellerId && String(product.sellerId) === String(user._id)) {
    return;
  }
  throw new AppError("Access denied. You can only manage your own products.", 403);
};

const buildProductQueryFilter = (queryParams) => {
  const filter = {};
  const includeInactive = queryParams.includeInactive === "true";

  if (!includeInactive) {
    filter.isActive = true;
  }

  // Public buyer storefront must only display APPROVED products
  if (queryParams.includeUnapproved !== "true") {
    filter.approvalStatus = "APPROVED";
  }

  const searchTerm = (queryParams.search || queryParams.keyword || "").trim();
  if (searchTerm) {
    const regex = new RegExp(escapeRegex(searchTerm), "i");
    filter.$or = [
      { name: regex },
      { description: regex },
      { category: regex },
      { material: regex }
    ];
  }

  if (queryParams.category && queryParams.category.trim()) {
    const catParam = queryParams.category.trim();
    if (mongoose.Types.ObjectId.isValid(catParam)) {
      filter.categoryId = catParam;
    } else {
      filter.category = new RegExp(`^${escapeRegex(catParam)}$`, "i");
    }
  }

  const minPrice = queryParams.minPrice !== undefined ? Number(queryParams.minPrice) : null;
  const maxPrice = queryParams.maxPrice !== undefined ? Number(queryParams.maxPrice) : null;
  if ((minPrice !== null && !Number.isNaN(minPrice)) || (maxPrice !== null && !Number.isNaN(maxPrice))) {
    filter.price = {};
    if (minPrice !== null && !Number.isNaN(minPrice)) filter.price.$gte = minPrice;
    if (maxPrice !== null && !Number.isNaN(maxPrice)) filter.price.$lte = maxPrice;
  }

  const ecoParam = queryParams.ecoFriendly ?? queryParams.isEcoFriendly;
  if (ecoParam === "true" || ecoParam === true) {
    filter.isEcoFriendly = true;
  } else if (ecoParam === "false" || ecoParam === false) {
    filter.isEcoFriendly = false;
  }

  return filter;
};

const resolveSortOrder = (sortKey) => {
  switch (sortKey) {
    case "price_asc":
      return { price: 1 };
    case "price_desc":
      return { price: -1 };
    case "sustainability":
      return { sustainabilityScore: -1, createdAt: -1 };
    default:
      return { createdAt: -1 };
  }
};

/**
 * GET /api/products
 * List products with filtering, search, sorting, and pagination.
 */
export const getAllProducts = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(500, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const filter = buildProductQueryFilter(req.query);
  const sort = resolveSortOrder(req.query.sort);

  const [products, total] = await Promise.all([
    Product.find(filter).sort(sort).skip(skip).limit(limit),
    Product.countDocuments(filter)
  ]);

  const enriched = await enrichProductsWithStock(products);
  const pagination = {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 1
  };

  res.status(200).json({
    success: true,
    content: enriched,
    products: enriched,
    pagination,
    data: {
      products: enriched,
      pagination
    }
  });
};

/**
 * GET /api/products/search?keyword=...
 * Search active products by keyword (matches frontend productService.searchProducts).
 */
export const searchProducts = async (req, res) => {
  return getAllProducts(req, res);
};

/**
 * GET /api/products/:id
 * Retrieve full product details along with live inventory stock.
 */
export const getProductById = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product || !product.isActive || product.approvalStatus !== "APPROVED") {
    throw new AppError("Product not found.", 404);
  }

  const [enriched] = await enrichProductsWithStock([product]);

  res.status(200).json({
    success: true,
    product: enriched,
    data: enriched
  });
};

/**
 * POST /api/products/upload
 * Upload a product image file to Cloudinary (Admin only).
 */
export const uploadProductImage = async (req, res) => {
  const urls = await collectUploadedImages(req);
  if (!urls.length) {
    throw new AppError("Please attach an image file under the 'image' or 'images' field.", 400);
  }

  res.status(200).json({
    success: true,
    message: "Image uploaded successfully.",
    imageUrl: urls[0],
    imageUrls: urls,
    data: { imageUrl: urls[0], imageUrls: urls }
  });
};

/**
 * POST /api/products
 * Create a new product and initialize its inventory inside a transaction (Admin only).
 */
export const createProduct = async (req, res) => {
  if (req.user?.role !== "SELLER") {
    throw new AppError("Only registered sellers may create and submit new products.", 403);
  }
  const {
    name,
    categoryId,
    category,
    description = "",
    price,
    originalPrice,
    brand = "",
    rating,
    reviewCount,
    imageUrl,
    image,
    images,
    material = "",
    sustainabilityScore = 80,
    isEcoFriendly,
    ecoFriendly,
    discountPercentage = 0,
    offerLabel = "",
    tags,
    moodTags,
    story = "",
    highlights,
    seoKeywords,
    compatibilityGroup = "GENERAL",
    customizable = true,
    recyclablePackaging = true,
    isReusable = false,
    isBiodegradable = false,
    certification = "",
    packagingInfo = "100% recyclable FSC-certified kraft box with paper cushioning",
    minNegotiablePrice = null,
    stock = 0,
    initialStock,
    reorderLevel = 15
  } = req.body;

  const uploadedUrls = await collectUploadedImages(req);
  const bodyUrls = normalizeImageUrlList(images, imageUrl || image || "");
  const resolvedImages = Array.from(new Set([...uploadedUrls, ...bodyUrls]));
  const resolvedImageUrl = resolvedImages[0] || "";

  const isAdmin = req.user?.role === "ADMIN";
  const sellerId = isAdmin ? (req.body.sellerId || null) : req.user._id;
  const sellerName = isAdmin
    ? (req.body.sellerName || req.user.businessName || "EcoGifts Official")
    : (req.user.businessName || req.user.name);
  const approvalStatus = isAdmin ? "APPROVED" : "PENDING";

  const resolvedEco =
    ecoFriendly !== undefined
      ? ecoFriendly === true || ecoFriendly === "true"
      : isEcoFriendly !== undefined
        ? isEcoFriendly === true || isEcoFriendly === "true"
        : true;

  const startingStock = initialStock !== undefined ? Number(initialStock) : Number(stock);

  const session = await mongoose.startSession();
  try {
    let createdProduct;

    await session.withTransaction(async () => {
      const categoryDoc = await resolveCategory({
        categoryId,
        categoryName: category,
        session
      });

      const [product] = await Product.create(
        [
          {
            categoryId: categoryDoc._id,
            category: categoryDoc.name,
            name: name.trim(),
            description: description.trim(),
            price: Number(price),
            ...(originalPrice !== undefined && { originalPrice: Number(originalPrice) }),
            brand: brand.trim(),
            ...(rating !== undefined && { rating: Number(rating) }),
            ...(reviewCount !== undefined && { reviewCount: Number(reviewCount) }),
            imageUrl: resolvedImageUrl,
            images: resolvedImages,
            material: material.trim(),
            sustainabilityScore: Number(sustainabilityScore),
            isEcoFriendly: resolvedEco,
            discountPercentage: Math.min(90, Math.max(0, Number(discountPercentage) || 0)),
            offerLabel: String(offerLabel || "").trim(),
            tags: parseStringArrayField(tags),
            moodTags: parseStringArrayField(moodTags),
            story: String(story || "").trim(),
            highlights: parseStringArrayField(highlights),
            seoKeywords: parseStringArrayField(seoKeywords),
            compatibilityGroup: String(compatibilityGroup || "GENERAL").toUpperCase(),
            customizable: customizable === true || customizable === "true",
            recyclablePackaging: recyclablePackaging !== false && recyclablePackaging !== "false",
            isReusable: isReusable === true || isReusable === "true",
            isBiodegradable: isBiodegradable === true || isBiodegradable === "true",
            certification: String(certification || "").trim(),
            packagingInfo: String(packagingInfo || "").trim() || "100% recyclable FSC-certified kraft box with paper cushioning",
            ...(minNegotiablePrice !== null && minNegotiablePrice !== "" && !Number.isNaN(Number(minNegotiablePrice))
              ? { minNegotiablePrice: Number(minNegotiablePrice) }
              : {}),
            isActive: true,
            sellerId,
            sellerName,
            approvalStatus,
            rejectionReason: "",
            approvedBy: isAdmin ? req.user._id : null,
            approvedAt: isAdmin ? new Date() : null
          }
        ],
        { session }
      );

      await createInitialInventory({
        productId: product._id,
        initialStock: startingStock,
        reorderLevel: Number(reorderLevel) || 15,
        session
      });

      createdProduct = product;
    });

    const [enriched] = await enrichProductsWithStock([createdProduct]);

    res.status(201).json({
      success: true,
      message: isAdmin
        ? "Product created and published successfully."
        : "Product submitted for admin approval.",
      product: enriched,
      data: enriched
    });
  } finally {
    await session.endSession();
  }
};

/**
 * PUT /api/products/:id
 * Update product details, sustainability attributes, price, or stock (Admin only).
 */
export const updateProduct = async (req, res) => {
  const { id } = req.params;
  const product = await Product.findById(id);

  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  assertProductMutationAccess(product, req.user);

  const {
    name,
    categoryId,
    category,
    description,
    price,
    originalPrice,
    brand,
    imageUrl,
    image,
    images,
    material,
    sustainabilityScore,
    isEcoFriendly,
    ecoFriendly,
    discountPercentage,
    offerLabel,
    tags,
    moodTags,
    story,
    highlights,
    seoKeywords,
    compatibilityGroup,
    customizable,
    recyclablePackaging,
    isReusable,
    isBiodegradable,
    certification,
    packagingInfo,
    minNegotiablePrice,
    isActive,
    stock,
    availableStock,
    reorderLevel,
    resubmit
  } = req.body;

  const uploadedUrls = await collectUploadedImages(req);

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      if (categoryId || (typeof category === "string" && category.trim())) {
        const categoryDoc = await resolveCategory({
          categoryId,
          categoryName: category,
          session
        });
        product.categoryId = categoryDoc._id;
        product.category = categoryDoc.name;
      }

      if (typeof name === "string" && name.trim()) product.name = name.trim();
      if (typeof description === "string") product.description = description.trim();
      if (price !== undefined && !Number.isNaN(Number(price))) product.price = Number(price);
      if (originalPrice !== undefined && !Number.isNaN(Number(originalPrice))) {
        product.originalPrice = Number(originalPrice);
      }
      if (typeof brand === "string") product.brand = brand.trim();

      if (uploadedUrls.length || images !== undefined || imageUrl !== undefined || image !== undefined) {
        const bodyUrls = normalizeImageUrlList(
          images !== undefined ? images : product.images,
          imageUrl !== undefined ? imageUrl : image !== undefined ? image : product.imageUrl
        );
        const merged = Array.from(new Set([...uploadedUrls, ...bodyUrls]));
        product.images = merged;
        product.imageUrl = merged[0] || "";
      }

      if (typeof material === "string") product.material = material.trim();
      if (sustainabilityScore !== undefined && !Number.isNaN(Number(sustainabilityScore))) {
        product.sustainabilityScore = Number(sustainabilityScore);
      }
      if (discountPercentage !== undefined && !Number.isNaN(Number(discountPercentage))) {
        product.discountPercentage = Math.min(90, Math.max(0, Number(discountPercentage)));
      }
      if (typeof offerLabel === "string") product.offerLabel = offerLabel.trim();
      if (tags !== undefined) product.tags = parseStringArrayField(tags);
      if (moodTags !== undefined) product.moodTags = parseStringArrayField(moodTags);
      if (typeof story === "string") product.story = story.trim();
      if (highlights !== undefined) product.highlights = parseStringArrayField(highlights);
      if (seoKeywords !== undefined) product.seoKeywords = parseStringArrayField(seoKeywords);
      if (typeof compatibilityGroup === "string" && compatibilityGroup.trim()) {
        product.compatibilityGroup = compatibilityGroup.trim().toUpperCase();
      }
      if (customizable !== undefined) {
        product.customizable = customizable === true || customizable === "true";
      }
      if (recyclablePackaging !== undefined) {
        product.recyclablePackaging = recyclablePackaging === true || recyclablePackaging === "true";
      }
      if (isReusable !== undefined) {
        product.isReusable = isReusable === true || isReusable === "true";
      }
      if (isBiodegradable !== undefined) {
        product.isBiodegradable = isBiodegradable === true || isBiodegradable === "true";
      }
      if (typeof certification === "string") {
        product.certification = certification.trim();
      }
      if (typeof packagingInfo === "string" && packagingInfo.trim()) {
        product.packagingInfo = packagingInfo.trim();
      }
      if (minNegotiablePrice !== undefined) {
        product.minNegotiablePrice =
          minNegotiablePrice === null || minNegotiablePrice === ""
            ? null
            : Math.max(0, Number(minNegotiablePrice));
      }

      if (ecoFriendly !== undefined || isEcoFriendly !== undefined) {
        const val = ecoFriendly ?? isEcoFriendly;
        product.isEcoFriendly = val === true || val === "true";
      }

      if (isActive !== undefined && req.user.role === "ADMIN") {
        product.isActive = isActive === true || isActive === "true";
      }

      if (req.user.role === "SELLER" && (product.approvalStatus === "REJECTED" || resubmit === true || resubmit === "true")) {
        product.approvalStatus = "PENDING";
        product.rejectionReason = "";
        product.approvedBy = null;
        product.approvedAt = null;
      }

      await product.save({ session });

      const targetStock = availableStock !== undefined ? availableStock : stock;
      if (targetStock !== undefined) {
        await setProductAvailableStock({
          productId: product._id,
          newStock: targetStock,
          reorderLevel,
          note: "Updated via product edit",
          session
        });
      } else if (reorderLevel !== undefined) {
        await Inventory.findOneAndUpdate(
          { productId: product._id },
          { $set: { reorderLevel: Math.max(0, Number(reorderLevel)) } },
          { session }
        );
      }
    });

    const [enriched] = await enrichProductsWithStock([product]);

    res.status(200).json({
      success: true,
      message: "Product updated successfully.",
      product: enriched,
      data: enriched
    });
  } finally {
    await session.endSession();
  }
};

/**
 * DELETE /api/products/:id
 * Soft-deactivate a product by default (preserves quotation & order history).
 * Pass ?permanent=true to permanently delete if not referenced by orders/quotations.
 */
export const deleteProduct = async (req, res) => {
  const { id } = req.params;
  const permanent = req.query.permanent === "true";

  const product = await Product.findById(id);
  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  assertProductMutationAccess(product, req.user);

  if (permanent) {
    const [referencedInQuotation, referencedInOrder] = await Promise.all([
      Quotation.exists({ "items.productId": id }),
      Order.exists({ "items.productId": id })
    ]);

    if (referencedInQuotation || referencedInOrder) {
      throw new AppError(
        "Cannot permanently delete a product referenced in quotations or orders. Deactivate it instead.",
        400
      );
    }

    await Inventory.deleteOne({ productId: id });
    await Product.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Product permanently deleted."
    });
  }

  product.isActive = false;
  await product.save();

  res.status(200).json({
    success: true,
    message: "Product deactivated successfully.",
    product: product.toJSON()
  });
};

/**
 * PATCH /api/products/:id/resubmit
 * Seller resubmits a rejected product for admin review.
 */
export const resubmitProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  assertProductMutationAccess(product, req.user);

  product.approvalStatus = "PENDING";
  product.rejectionReason = "";
  product.approvedBy = null;
  product.approvedAt = null;
  await product.save();

  const [enriched] = await enrichProductsWithStock([product]);
  res.status(200).json({
    success: true,
    message: "Product resubmitted for admin review.",
    product: enriched,
    data: enriched
  });
};

/**
 * GET /api/products/:id/sustainability
 * Smart Sustainable Shopping insights: packaging specs & real eco-friendly alternatives.
 */
export const getProductSustainability = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product || !product.isActive || product.approvalStatus !== "APPROVED") {
    throw new AppError("Product not found.", 404);
  }

  const [enriched] = await enrichProductsWithStock([product]);
  const alternativeDocs = await Product.find({
    _id: { $ne: product._id },
    isActive: true,
    approvalStatus: "APPROVED",
    isEcoFriendly: true,
    $or: [{ category: product.category }, { sustainabilityScore: { $gte: product.sustainabilityScore || 80 } }]
  })
    .sort({ sustainabilityScore: -1 })
    .limit(4);
  const alternatives = await enrichProductsWithStock(alternativeDocs);

  res.status(200).json({
    success: true,
    sustainability: {
      productId: enriched.id,
      isEcoFriendly: enriched.isEcoFriendly,
      sustainabilityScore: enriched.sustainabilityScore,
      material: enriched.material || "Sustainable composite",
      recyclablePackaging: enriched.recyclablePackaging !== false,
      packagingInfo: enriched.packagingInfo || "100% recyclable FSC-certified kraft box with paper cushioning",
      labels: [
        enriched.isEcoFriendly ? "Eco-Certified Material" : "Standard Product",
        enriched.recyclablePackaging !== false ? "Recyclable Packaging" : "Standard Packaging",
        `Score ${enriched.sustainabilityScore}/100`
      ],
      alternatives
    }
  });
};

/**
 * POST /api/products/sustainability/cart-check
 * Combined shipping consolidation suggestions based on actual sellers/items in the cart.
 */
export const checkCartCombinedShipping = async (req, res) => {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const productIds = items.map((i) => i.productId || i.id).filter((id) => mongoose.Types.ObjectId.isValid(String(id)));
  const products = await Product.find({ _id: { $in: productIds }, isActive: true, approvalStatus: "APPROVED" });

  const bySeller = new Map();
  for (const p of products) {
    const key = p.sellerName || "EcoGifts Official";
    if (!bySeller.has(key)) bySeller.set(key, []);
    bySeller.get(key).push({ id: String(p._id), name: p.name });
  }

  const consolidatedGroups = Array.from(bySeller.entries())
    .filter(([, list]) => list.length > 1)
    .map(([sellerName, list]) => ({
      sellerName,
      itemCount: list.length,
      items: list,
      suggestion: `Combine all ${list.length} items from "${sellerName}" into a single recyclable kraft parcel to minimize duplicate packaging boxes.`
    }));

  res.status(200).json({
    success: true,
    canConsolidate: consolidatedGroups.length > 0,
    consolidatedGroups
  });
};
