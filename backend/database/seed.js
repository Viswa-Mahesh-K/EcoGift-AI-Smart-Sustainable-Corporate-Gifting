import "dotenv/config";
import bcrypt from "bcryptjs";
import { closeDB, connectDB } from "../src/config/db.js";
import {
  Category,
  Company,
  Inventory,
  InventoryMovement,
  Order,
  Product,
  Quotation,
  User
} from "../src/models/index.js";

const SAMPLE_CATEGORIES = [
  {
    name: "Eco Deskware",
    description: "Biodegradable, recycled, and bamboo office essentials for daily corporate use."
  },
  {
    name: "Reusable Drinkware",
    description: "BPA-free stainless steel, bamboo-wrapped, and copper hydration giftware."
  },
  {
    name: "Organic Wellness",
    description: "Plastic-free wellness hampers, herbal teas, and soy-wax aromatherapy gifts."
  },
  {
    name: "Artisan Packaging",
    description: "Recycled kraft gift boxes, jute totes, and reusable cotton drawstring wraps."
  }
];

const SAMPLE_PRODUCTS = [
  {
    name: "Bamboo Wireless Desk Organizer",
    category: "Eco Deskware",
    description: "Crafted from FSC-certified natural bamboo with a built-in Qi wireless charger and pen holder.",
    price: 1299,
    imageUrl: "https://placehold.co/600x400?text=Bamboo+Desk+Organizer",
    material: "FSC-Certified Bamboo",
    sustainabilityScore: 92,
    isEcoFriendly: true,
    initialStock: 150
  },
  {
    name: "Recycled Seed Paper Notebook & Pen Set",
    category: "Eco Deskware",
    description: "Plantable cotton-rag seed paper notebook paired with a biodegradable wheat-straw ballpoint pen.",
    price: 349,
    imageUrl: "https://placehold.co/600x400?text=Seed+Paper+Notebook",
    material: "Plantable Seed Paper & Wheat Straw",
    sustainabilityScore: 96,
    isEcoFriendly: true,
    initialStock: 400
  },
  {
    name: "Insulated Bamboo-Clad Steel Flask (500ml)",
    category: "Reusable Drinkware",
    description: "Double-wall vacuum-insulated 304 stainless steel bottle wrapped in sustainably harvested bamboo.",
    price: 799,
    imageUrl: "https://placehold.co/600x400?text=Bamboo+Steel+Flask",
    material: "304 Stainless Steel & Bamboo",
    sustainabilityScore: 90,
    isEcoFriendly: true,
    initialStock: 250
  },
  {
    name: "Hammered Pure Copper Tumbler Set",
    category: "Reusable Drinkware",
    description: "Handcrafted pure copper wellness tumblers packaged in a zero-plastic recycled gift sleeve.",
    price: 949,
    imageUrl: "https://placehold.co/600x400?text=Copper+Tumbler+Set",
    material: "Pure Recyclable Copper",
    sustainabilityScore: 88,
    isEcoFriendly: true,
    initialStock: 120
  },
  {
    name: "Organic Darjeeling Green Tea & Honey Trio",
    category: "Organic Wellness",
    description: "Single-origin loose-leaf organic tea tins paired with raw forest honey in reusable glass jars.",
    price: 649,
    imageUrl: "https://placehold.co/600x400?text=Organic+Tea+Trio",
    material: "Glass Jars & Tin Canisters",
    sustainabilityScore: 94,
    isEcoFriendly: true,
    initialStock: 200
  },
  {
    name: "Hand-Poured Soy Wax Lemongrass Candle",
    category: "Organic Wellness",
    description: "Clean-burning 100% soy wax candle with essential oils inside a reusable ceramic vessel.",
    price: 499,
    imageUrl: "https://placehold.co/600x400?text=Soy+Wax+Candle",
    material: "Natural Soy Wax & Ceramic",
    sustainabilityScore: 91,
    isEcoFriendly: true,
    initialStock: 180
  },
  {
    name: "Heavy-Duty Organic Jute Corporate Tote",
    category: "Artisan Packaging",
    description: "Reinforced laminated-free jute conference tote with organic cotton handles.",
    price: 299,
    imageUrl: "https://placehold.co/600x400?text=Jute+Corporate+Tote",
    material: "100% Unbleached Jute",
    sustainabilityScore: 95,
    isEcoFriendly: true,
    initialStock: 500
  },
  {
    name: "Cork & Recycled Felt Laptop Sleeve (15-inch)",
    category: "Eco Deskware",
    description: "Water-resistant natural Portuguese cork paired with recycled PET felt lining.",
    price: 1149,
    imageUrl: "https://placehold.co/600x400?text=Cork+Laptop+Sleeve",
    material: "Natural Cork & Recycled PET Felt",
    sustainabilityScore: 89,
    isEcoFriendly: true,
    initialStock: 90
  }
];

const ensureIndexes = async () => {
  await Promise.all([
    Company.syncIndexes(),
    User.syncIndexes(),
    Category.syncIndexes(),
    Product.syncIndexes(),
    Inventory.syncIndexes(),
    Quotation.syncIndexes(),
    Order.syncIndexes()
  ]);
};

const seedDatabase = async () => {
  const dbInfo = await connectDB();
  console.log(`[SEED] Connected to "${dbInfo.database}" on "${dbInfo.host}"`);

  await ensureIndexes();
  console.log("[SEED] Indexes verified.");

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

  // 2. Seed Admin & Customer users (hashed passwords)
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin@12345";
  const customerPassword = process.env.SEED_CUSTOMER_PASSWORD || "Customer@12345";

  const existingAdmin = await User.findOne({ email: "admin@ecogifts.com" });
  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    await User.create({
      name: "Platform Admin",
      email: "admin@ecogifts.com",
      password: hashedPassword,
      role: "ADMIN",
      companyName: "EcoGifts Platform",
      phone: "+91-9000000001"
    });
    console.log("[SEED] Created admin user: admin@ecogifts.com");
  }

  const existingCustomer = await User.findOne({ email: "buyer@ecocorp.com" });
  if (!existingCustomer) {
    const hashedPassword = await bcrypt.hash(customerPassword, 10);
    await User.create({
      companyId: company._id,
      companyName: company.companyName,
      name: "Aarav Mehta",
      email: "buyer@ecocorp.com",
      password: hashedPassword,
      role: "CUSTOMER",
      phone: "+91-9876543210"
    });
    console.log("[SEED] Created customer user: buyer@ecocorp.com");
  }

  // 3. Seed Categories
  const categoryMap = new Map();
  for (const catData of SAMPLE_CATEGORIES) {
    const category = await Category.findOneAndUpdate(
      { name: catData.name },
      { $setOnInsert: catData },
      { upsert: true, returnDocument: "after" }
    );
    categoryMap.set(category.name, category);
  }
  console.log(`[SEED] Verified ${categoryMap.size} categories.`);

  // 4. Seed Products, Inventories & initial InventoryMovements
  let productsCreated = 0;
  for (const item of SAMPLE_PRODUCTS) {
    const categoryDoc = categoryMap.get(item.category);
    let product = await Product.findOne({ name: item.name });

    if (!product) {
      product = await Product.create({
        categoryId: categoryDoc._id,
        category: categoryDoc.name,
        name: item.name,
        description: item.description,
        price: item.price,
        imageUrl: item.imageUrl,
        material: item.material,
        sustainabilityScore: item.sustainabilityScore,
        isEcoFriendly: item.isEcoFriendly,
        isActive: true
      });
      productsCreated += 1;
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

  console.log(`[SEED] Products created: ${productsCreated} (total sample catalog: ${SAMPLE_PRODUCTS.length})`);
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
