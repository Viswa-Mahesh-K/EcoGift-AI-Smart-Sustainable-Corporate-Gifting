import mongoose from "mongoose";
import { AppError } from "../middleware/errorMiddleware.js";
import { Inventory, InventoryMovement, Product } from "../models/index.js";

/**
 * Create an initial Inventory document and RESTOCK movement when a product is added.
 */
export const createInitialInventory = async ({
  productId,
  initialStock = 0,
  reorderLevel = 15,
  session = null
}) => {
  const stockQty = Math.max(0, Number(initialStock) || 0);
  const reorder = Math.max(0, Number(reorderLevel) || 15);

  const [inventory] = await Inventory.create(
    [
      {
        productId,
        availableStock: stockQty,
        reservedStock: 0,
        reorderLevel: reorder
      }
    ],
    { session }
  );

  if (stockQty > 0) {
    await InventoryMovement.create(
      [
        {
          productId,
          movementType: "RESTOCK",
          quantity: stockQty,
          note: "Initial product stock"
        }
      ],
      { session }
    );
  }

  return inventory;
};

/**
 * Set a product's availableStock to an explicit non-negative value and log the delta.
 */
export const setProductAvailableStock = async ({
  productId,
  newStock,
  reorderLevel,
  note = "Admin stock update",
  session = null
}) => {
  const targetStock = Number(newStock);
  if (Number.isNaN(targetStock) || targetStock < 0) {
    throw new AppError("Stock quantity must be a non-negative number.", 400);
  }

  let inventory = await Inventory.findOne({ productId }).session(session);
  if (!inventory) {
    return createInitialInventory({
      productId,
      initialStock: targetStock,
      reorderLevel,
      session
    });
  }

  const previousStock = inventory.availableStock;
  const delta = targetStock - previousStock;

  inventory.availableStock = targetStock;
  if (reorderLevel !== undefined && !Number.isNaN(Number(reorderLevel))) {
    inventory.reorderLevel = Math.max(0, Number(reorderLevel));
  }
  await inventory.save({ session });

  if (delta !== 0) {
    await InventoryMovement.create(
      [
        {
          productId,
          movementType: delta > 0 ? "RESTOCK" : "ADJUSTMENT",
          quantity: Math.abs(delta),
          note: `${note} (${previousStock} -> ${targetStock})`
        }
      ],
      { session }
    );
  }

  return inventory;
};

/**
 * Adjust inventory by movementType (RESTOCK adds, DEDUCT subtracts, ADJUSTMENT sets stock).
 */
export const adjustStock = async ({
  productId,
  quantity,
  movementType = "RESTOCK",
  reorderLevel,
  note = ""
}) => {
  const qty = Number(quantity);
  const type = String(movementType).toUpperCase();

  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  const session = await mongoose.startSession();
  try {
    let updatedInventory;

    await session.withTransaction(async () => {
      let inventory = await Inventory.findOne({ productId }).session(session);
      if (!inventory) {
        inventory = await createInitialInventory({
          productId,
          initialStock: 0,
          reorderLevel: reorderLevel ?? 15,
          session
        });
      }

      if (type === "ADJUSTMENT") {
        updatedInventory = await setProductAvailableStock({
          productId,
          newStock: qty,
          reorderLevel,
          note: note || "Manual stock adjustment",
          session
        });
        return;
      }

      if (!Number.isInteger(qty) || qty < 1) {
        throw new AppError("Quantity must be a positive integer.", 400);
      }

      if (type === "RESTOCK") {
        updatedInventory = await Inventory.findOneAndUpdate(
          { productId },
          {
            $inc: { availableStock: qty },
            ...(reorderLevel !== undefined && {
              $set: { reorderLevel: Math.max(0, Number(reorderLevel)) }
            })
          },
          { returnDocument: "after", session }
        );
      } else if (type === "DEDUCT") {
        updatedInventory = await Inventory.findOneAndUpdate(
          { productId, availableStock: { $gte: qty } },
          { $inc: { availableStock: -qty } },
          { returnDocument: "after", session }
        );

        if (!updatedInventory) {
          throw new AppError("Insufficient available stock to deduct.", 400);
        }
      } else {
        throw new AppError(
          "Unsupported movementType. Use RESTOCK, DEDUCT, or ADJUSTMENT.",
          400
        );
      }

      await InventoryMovement.create(
        [
          {
            productId,
            movementType: type,
            quantity: qty,
            note: note || `Admin ${type.toLowerCase()}`
          }
        ],
        { session }
      );
    });

    return updatedInventory;
  } finally {
    await session.endSession();
  }
};

/**
 * Atomically reserve stock for all items in an order inside an active MongoDB transaction.
 * Prevents overselling via conditional $gte check on availableStock.
 */
export const reserveStockForOrder = async ({ items, orderId, session }) => {
  for (const item of items) {
    const updated = await Inventory.findOneAndUpdate(
      {
        productId: item.productId,
        availableStock: { $gte: item.quantity }
      },
      {
        $inc: {
          availableStock: -item.quantity,
          reservedStock: item.quantity
        }
      },
      { returnDocument: "after", session }
    );

    if (!updated) {
      throw new AppError(
        `Insufficient available stock for "${item.productName || item.productId}".`,
        400
      );
    }

    await InventoryMovement.create(
      [
        {
          productId: item.productId,
          orderId,
          movementType: "RESERVE",
          quantity: item.quantity,
          note: "Reserved for bulk order"
        }
      ],
      { session }
    );
  }
};

/**
 * Release reserved stock back to availableStock when an eligible order is cancelled.
 */
export const releaseReservedStock = async ({ items, orderId, session }) => {
  for (const item of items) {
    const updated = await Inventory.findOneAndUpdate(
      {
        productId: item.productId,
        reservedStock: { $gte: item.quantity }
      },
      {
        $inc: {
          availableStock: item.quantity,
          reservedStock: -item.quantity
        }
      },
      { returnDocument: "after", session }
    );

    if (!updated) {
      // Fallback: if stock was already partially released or adjusted, restore availableStock safely
      await Inventory.findOneAndUpdate(
        { productId: item.productId },
        { $inc: { availableStock: item.quantity } },
        { session }
      );
    }

    await InventoryMovement.create(
      [
        {
          productId: item.productId,
          orderId,
          movementType: "RELEASE",
          quantity: item.quantity,
          note: "Released from cancelled order"
        }
      ],
      { session }
    );
  }
};

/**
 * Finalize deduction of reservedStock once an order is shipped/delivered.
 */
export const consumeReservedStock = async ({ items, orderId, session }) => {
  for (const item of items) {
    await Inventory.findOneAndUpdate(
      {
        productId: item.productId,
        reservedStock: { $gte: item.quantity }
      },
      {
        $inc: { reservedStock: -item.quantity }
      },
      { session }
    );

    await InventoryMovement.create(
      [
        {
          productId: item.productId,
          orderId,
          movementType: "DEDUCT",
          quantity: item.quantity,
          note: "Fulfilled and deducted from reserved stock"
        }
      ],
      { session }
    );
  }
};

/**
 * List inventory status across products, flagging low-stock items (availableStock <= reorderLevel).
 */
export const getInventoryOverview = async ({ lowStockOnly = false } = {}) => {
  const inventories = await Inventory.find()
    .populate("productId", "name category price isActive imageUrl")
    .sort({ availableStock: 1 });

  const items = inventories
    .filter((inv) => inv.productId && inv.productId.isActive !== false)
    .map((inv) => {
      const product = inv.productId.toJSON ? inv.productId.toJSON() : inv.productId;
      const isLowStock = inv.availableStock <= inv.reorderLevel;

      return {
        id: String(inv._id),
        productId: String(product._id),
        productName: product.name,
        category: product.category,
        price: product.price,
        availableStock: inv.availableStock,
        reservedStock: inv.reservedStock,
        reorderLevel: inv.reorderLevel,
        isLowStock,
        updatedAt: inv.updatedAt
      };
    });

  const filtered = lowStockOnly ? items.filter((item) => item.isLowStock) : items;
  const lowStockCount = items.filter((item) => item.isLowStock).length;

  return {
    items: filtered,
    lowStockCount,
    totalTrackedProducts: items.length
  };
};

/**
 * Retrieve paginated inventory movement audit history for a product (or all products).
 */
export const getInventoryMovements = async ({ productId = null, page = 1, limit = 20 }) => {
  const filter = productId ? { productId } : {};
  const skip = (page - 1) * limit;

  const [movements, total] = await Promise.all([
    InventoryMovement.find(filter)
      .populate("productId", "name category")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    InventoryMovement.countDocuments(filter)
  ]);

  return {
    movements: movements.map((m) => m.toJSON()),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1
    }
  };
};
