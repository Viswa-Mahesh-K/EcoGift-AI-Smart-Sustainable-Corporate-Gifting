import "dotenv/config";
import bcrypt from "bcryptjs";
import { closeDB, connectDB } from "../src/config/db.js";
import {
  Cart,
  Category,
  Company,
  Inventory,
  InventoryMovement,
  Order,
  Payment,
  Payout,
  PlatformConfig,
  Product,
  Quotation,
  SellerEarning,
  User,
  Wishlist
} from "../src/models/index.js";
import { DEMO_CATEGORIES, DEMO_PRODUCTS } from "./demoCatalog.js";

const ensureIndexes = async () => {
  await Promise.all([
    Company.syncIndexes(),
    User.syncIndexes(),
    Category.syncIndexes(),
    Product.syncIndexes(),
    Inventory.syncIndexes(),
    Quotation.syncIndexes(),
    Order.syncIndexes(),
    PlatformConfig.syncIndexes(),
    Payment.syncIndexes(),
    SellerEarning.syncIndexes(),
    Payout.syncIndexes(),
    Cart.syncIndexes(),
    Wishlist.syncIndexes()
  ]);
};

const seedDatabase = async () => {
  const dbInfo = await connectDB();
  console.log(`[SEED] Connected to "${dbInfo.database}" on "${dbInfo.host}"`);

  await ensureIndexes();
  console.log("[SEED] Indexes verified.");

  // 0. Ensure default PlatformConfig (commissionRate: 10%, gstRate: 18%)
  await PlatformConfig.findOneAndUpdate(
    { key: "default" },
    {
      $setOnInsert: {
        key: "default",
        commissionRate: Number(process.env.PLATFORM_COMMISSION_RATE) || 0.1,
        gstRate: Number(process.env.GST_RATE) || 0.18
      }
    },
    { upsert: true }
  );

  // 1. Seed sample corporate company
  let company = await Company.findOne({ companyName: "EcoCorp Solutions Pvt Ltd" });
  if (!company) {
    company = await Company.create({
      companyName: "EcoCorp Solutions Pvt Ltd",
      gstin: "29AABCE1234F1Z5",
      address: "42 Green Tech Park, Bengaluru, Karnataka 560103",
      contactEmail: "procurement@ecocorp.example.com",
      contactPhone: "+91-9876543210"
    });
    console.log("[SEED] Created sample company:", company.companyName);
  }

  // 2. Seed Admin, Buyer, and Seller users (hashed passwords)
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin@12345";
  const buyerPassword = process.env.SEED_CUSTOMER_PASSWORD || "Customer@12345";
  const sellerPassword = process.env.SEED_SELLER_PASSWORD || "Seller@12345";

  const existingAdmin = await User.findOne({ email: "admin@ecogifts.com" });
  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    await User.create({
      name: "Platform Admin",
      email: "admin@ecogifts.com",
      password: hashedPassword,
      role: "ADMIN",
      companyName: "EcoGifts Platform",
      phone: "+91-9000000001",
      isActive: true
    });
    console.log("[SEED] Created admin user: admin@ecogifts.com");
  }

  const existingBuyer = await User.findOne({ email: "buyer@ecocorp.com" });
  if (!existingBuyer) {
    const hashedPassword = await bcrypt.hash(buyerPassword, 10);
    await User.create({
      companyId: company._id,
      companyName: company.companyName,
      name: "Aarav Mehta",
      email: "buyer@ecocorp.com",
      password: hashedPassword,
      role: "BUYER",
      phone: "+91-9876543210",
      isActive: true
    });
    console.log("[SEED] Created buyer user: buyer@ecocorp.com");
  } else if (existingBuyer.role === "CUSTOMER") {
    existingBuyer.role = "BUYER";
    await existingBuyer.save();
  }

  const existingSeller = await User.findOne({ email: "seller@artisangifts.com" });
  if (!existingSeller) {
    const hashedPassword = await bcrypt.hash(sellerPassword, 10);
    await User.create({
      name: "Mahesh V",
      email: "seller@artisangifts.com",
      password: hashedPassword,
      role: "SELLER",
      sellerStatus: "APPROVED",
      businessName: "Artisan Eco Studio",
      companyName: "Artisan Eco Studio",
      gstin: "29AABCA9876K1Z2",
      phone: "+91-9811223344",
      isActive: true,
      payoutDetails: {
        accountHolderName: "Mahesh V",
        upiId: "artisaneco@upi",
        bankName: "HDFC Bank",
        bankAccountLast4: "4821",
        ifscCode: "HDFC0001234"
      }
    });
    console.log("[SEED] Created seller user: Mahesh V (seller@artisangifts.com)");
  } else if (existingSeller.name !== "Mahesh V") {
    existingSeller.name = "Mahesh V";
    if (existingSeller.payoutDetails) {
      existingSeller.payoutDetails.accountHolderName = "Mahesh V";
    }
    await existingSeller.save();
    console.log("[SEED] Updated demo seller name to: Mahesh V");
  }

  // 3. Seed all Categories idempotently
  const categoryMap = new Map();
  for (const catData of DEMO_CATEGORIES) {
    const category = await Category.findOneAndUpdate(
      { name: catData.name },
      { $setOnInsert: catData },
      { upsert: true, returnDocument: "after" }
    );
    categoryMap.set(category.name, category);
  }
  console.log(`[SEED] Verified ${categoryMap.size} categories.`);

  // 4. Seed Demo Products, Inventories & initial InventoryMovements (never overwrites existing user products)
  let productsCreated = 0;
  const createdByCategory = {};

  for (const item of DEMO_PRODUCTS) {
    const categoryDoc = categoryMap.get(item.category);
    let product = await Product.findOne({ name: item.name });

    if (!product) {
      product = await Product.create({
        categoryId: categoryDoc._id,
        category: categoryDoc.name,
        name: item.name,
        description: item.description,
        price: item.price,
        originalPrice: item.originalPrice ?? null,
        brand: item.brand || "",
        rating: item.rating ?? 4.8,
        reviewCount: item.reviewCount ?? 45,
        imageUrl: item.imageUrl,
        images: [item.imageUrl],
        material: item.material,
        sustainabilityScore: item.sustainabilityScore,
        isEcoFriendly: item.isEcoFriendly,
        approvalStatus: "APPROVED",
        isActive: true
      });
      productsCreated += 1;
      createdByCategory[categoryDoc.name] = (createdByCategory[categoryDoc.name] || 0) + 1;
    } else {
      let dirty = false;
      if (/placehold\.co/i.test(product.imageUrl || "")) {
        product.imageUrl = item.imageUrl;
        product.images = [item.imageUrl];
        dirty = true;
      }
      if (product.price !== item.price || product.originalPrice !== (item.originalPrice ?? null)) {
        product.price = item.price;
        product.originalPrice = item.originalPrice ?? null;
        dirty = true;
      }
      if (!product.brand && item.brand) {
        product.brand = item.brand;
        dirty = true;
      }
      if (dirty) {
        await product.save();
      }
    }

    const existingInventory = await Inventory.findOne({ productId: product._id });
    if (!existingInventory) {
      await Inventory.create({
        productId: product._id,
        availableStock: item.initialStock,
        reservedStock: 0,
        reorderLevel: 15
      });

      await InventoryMovement.create({
        productId: product._id,
        movementType: "RESTOCK",
        quantity: item.initialStock,
        note: "Initial seed stock"
      });
    }
  }

  console.log(
    `[SEED] New demo products inserted: ${productsCreated} (catalog blueprint total: ${DEMO_PRODUCTS.length})`
  );

  // Backfill legacy pre-multi-vendor products so existing storefront items stay APPROVED
  const backfill = await Product.updateMany(
    { $or: [{ approvalStatus: { $exists: false } }, { approvalStatus: null }] },
    { $set: { approvalStatus: "APPROVED" } }
  );
  if (backfill.modifiedCount > 0) {
    console.log(`[SEED] Backfilled approvalStatus=APPROVED on ${backfill.modifiedCount} existing products.`);
  }
  if (productsCreated > 0) {
    console.log("[SEED] Inserted per category:", JSON.stringify(createdByCategory));
  }
};

seedDatabase()
  .then(() => {
    console.log("[SEED] Database seeding completed successfully.");
  })
  .catch((error) => {
    console.error("[SEED] Seeding failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDB();
  });
