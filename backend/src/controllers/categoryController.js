import { AppError } from "../middleware/errorMiddleware.js";
import { Category, Product } from "../models/index.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * GET /api/categories
 * List all product categories sorted alphabetically.
 */
export const getAllCategories = async (_req, res) => {
  const categories = await Category.find().sort({ name: 1 });
  const items = categories.map((cat) => cat.toJSON());

  res.status(200).json({
    success: true,
    content: items,
    categories: items,
    data: {
      categories: items
    }
  });
};

/**
 * POST /api/categories
 * Create a new category (Admin only).
 */
export const createCategory = async (req, res) => {
  const { name, description = "" } = req.body;
  const trimmedName = name.trim();

  const existing = await Category.findOne({
    name: new RegExp(`^${escapeRegex(trimmedName)}$`, "i")
  });

  if (existing) {
    throw new AppError("A category with this name already exists.", 409);
  }

  const category = await Category.create({
    name: trimmedName,
    description: description.trim()
  });

  const catJson = category.toJSON();
  res.status(201).json({
    success: true,
    message: "Category created successfully.",
    category: catJson,
    data: catJson
  });
};

/**
 * PUT /api/categories/:id
 * Update an existing category and sync category name on linked products (Admin only).
 */
export const updateCategory = async (req, res) => {
  const { id } = req.params;
  const { name, description } = req.body;

  const category = await Category.findById(id);
  if (!category) {
    throw new AppError("Category not found.", 404);
  }

  if (typeof name === "string" && name.trim()) {
    const trimmedName = name.trim();
    const duplicate = await Category.findOne({
      _id: { $ne: id },
      name: new RegExp(`^${escapeRegex(trimmedName)}$`, "i")
    });

    if (duplicate) {
      throw new AppError("Another category with this name already exists.", 409);
    }
    category.name = trimmedName;
  }

  if (typeof description === "string") {
    category.description = description.trim();
  }

  await category.save();

  await Product.updateMany(
    { categoryId: category._id },
    { $set: { category: category.name } }
  );

  const catJson = category.toJSON();
  res.status(200).json({
    success: true,
    message: "Category updated successfully.",
    category: catJson,
    data: catJson
  });
};

/**
 * DELETE /api/categories/:id
 * Delete a category only if no active products belong to it (Admin only).
 */
export const deleteCategory = async (req, res) => {
  const { id } = req.params;

  const category = await Category.findById(id);
  if (!category) {
    throw new AppError("Category not found.", 404);
  }

  const linkedProducts = await Product.countDocuments({
    categoryId: category._id,
    isActive: true
  });

  if (linkedProducts > 0) {
    throw new AppError(
      `Cannot delete category while ${linkedProducts} active product(s) belong to it.`,
      400
    );
  }

  await Category.findByIdAndDelete(id);

  res.status(200).json({
    success: true,
    message: "Category deleted successfully."
  });
};
