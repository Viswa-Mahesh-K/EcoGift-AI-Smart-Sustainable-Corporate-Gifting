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
const enrichProductsWithStock = async (products) => {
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

const buildProductQueryFilter = (queryParams) => {
  const filter = {};
  const includeInactive = queryParams.includeInactive === "true";

  if (!includeInactive) {
    filter.isActive = true;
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
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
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
  if (!product || !product.isActive) {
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
  if (!req.file) {
    throw new AppError("Please attach an image file under the 'image' field.", 400);
  }

  const uploaded = await uploadImageBuffer(req.file.buffer);

  res.status(200).json({
    success: true,
    message: "Image uploaded successfully.",
    imageUrl: uploaded.imageUrl,
    publicId: uploaded.publicId,
    data: uploaded
  });
};

/**
 * POST /api/products
 * Create a new product and initialize its inventory inside a transaction (Admin only).
 */
export const createProduct = async (req, res) => {
  const {
    name,
    categoryId,
    category,
    description = "",
    price,
    imageUrl,
    image,
    material = "",
    sustainabilityScore = 80,
    isEcoFriendly,
    ecoFriendly,
    stock = 0,
    initialStock,
    reorderLevel = 15
  } = req.body;

  let resolvedImageUrl = (imageUrl || image || "").trim();
  if (req.file) {
    const uploaded = await uploadImageBuffer(req.file.buffer);
    resolvedImageUrl = uploaded.imageUrl;
  }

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
            imageUrl: resolvedImageUrl,
            material: material.trim(),
            sustainabilityScore: Number(sustainabilityScore),
            isEcoFriendly: resolvedEco,
            isActive: true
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
      message: "Product created successfully.",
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

  const {
    name,
    categoryId,
    category,
    description,
    price,
    imageUrl,
    image,
    material,
    sustainabilityScore,
    isEcoFriendly,
    ecoFriendly,
    isActive,
    stock,
    availableStock,
    reorderLevel
  } = req.body;

  let uploadedImageUrl = null;
  if (req.file) {
    const uploaded = await uploadImageBuffer(req.file.buffer);
    uploadedImageUrl = uploaded.imageUrl;
  }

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
      if (uploadedImageUrl) {
        product.imageUrl = uploadedImageUrl;
      } else if (imageUrl !== undefined || image !== undefined) {
        product.imageUrl = String(imageUrl ?? image ?? "").trim();
      }
      if (typeof material === "string") product.material = material.trim();
      if (sustainabilityScore !== undefined && !Number.isNaN(Number(sustainabilityScore))) {
        product.sustainabilityScore = Number(sustainabilityScore);
      }

      if (ecoFriendly !== undefined || isEcoFriendly !== undefined) {
        const val = ecoFriendly ?? isEcoFriendly;
        product.isEcoFriendly = val === true || val === "true";
      }

      if (isActive !== undefined) {
        product.isActive = isActive === true || isActive === "true";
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
