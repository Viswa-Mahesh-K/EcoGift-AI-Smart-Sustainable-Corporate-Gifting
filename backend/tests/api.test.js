import "dotenv/config";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import app from "../src/app.js";
import { closeDB, connectDB } from "../src/config/db.js";
import {
  Company,
  Hamper,
  Inventory,
  InventoryMovement,
  Order,
  Quotation,
  RecommendationHistory,
  User
} from "../src/models/index.js";
import { calculateQuotationPricing, getBulkDiscountRate } from "../src/services/pricingService.js";

describe("Pricing Service Unit Tests", () => {
  it("applies bulk discount tiers accurately", () => {
    assert.equal(getBulkDiscountRate(10), 0);
    assert.equal(getBulkDiscountRate(20), 0.05);
    assert.equal(getBulkDiscountRate(50), 0.08);
    assert.equal(getBulkDiscountRate(100), 0.12);
  });

  it("calculates subtotal, discount, taxable amount, 18% GST, and grand total", () => {
    const pricing = calculateQuotationPricing([{ unitPrice: 1000, quantity: 25 }]);
    assert.equal(pricing.subtotal, 25000);
    assert.equal(pricing.discount, 1250);
    assert.equal(pricing.taxableAmount, 23750);
    assert.equal(pricing.taxAmount, 4275);
    assert.equal(pricing.grandTotal, 28025);
  });
});

describe("End-to-End API Integration Tests", () => {
  let server;
  let base;
  let customerToken;
  let adminToken;
  let tempEmail;
  let tempHamperId;
  let tempProductId;
  let originalAvailable;
  let originalReserved;
  const createdQuotationIds = [];
  const createdOrderIds = [];

  const api = async (path, opts = {}) => {
    const res = await fetch(`${base}${path}`, {
      ...opts,
      headers: {
        "Content-Type": "application/json",
        ...(opts.headers || {})
      }
    });
    const ct = res.headers.get("content-type") || "";
    const body = ct.includes("application/pdf")
      ? Buffer.from(await res.arrayBuffer())
      : await res.json();
    return { status: res.status, headers: res.headers, body };
  };

  before(async () => {
    await connectDB();
    server = app.listen(0);
    const { port } = server.address();
    base = `http://127.0.0.1:${port}/api`;
  });

  after(async () => {
    if (createdOrderIds.length) {
      await InventoryMovement.deleteMany({ orderId: { $in: createdOrderIds } });
      await Order.deleteMany({ _id: { $in: createdOrderIds } });
    }
    if (createdQuotationIds.length) {
      await Quotation.deleteMany({ _id: { $in: createdQuotationIds } });
    }
    if (tempHamperId) {
      await Hamper.deleteOne({ _id: tempHamperId });
    }
    if (tempEmail) {
      await User.deleteOne({ email: tempEmail });
      await Company.deleteOne({ companyName: "E2E Green Corp" });
    }
    if (tempProductId && originalAvailable !== undefined) {
      await Inventory.findOneAndUpdate(
        { productId: tempProductId },
        { $set: { availableStock: originalAvailable, reservedStock: originalReserved } }
      );
    }
    await RecommendationHistory.deleteMany({});
    server?.close();
    await closeDB();
  });

  it("responds OK on health, DB health, CORS preflight, and 404 handler", async () => {
    const health = await api("/health");
    assert.equal(health.status, 200);
    assert.equal(health.body.status, "OK");

    const dbHealth = await api("/health/db");
    assert.equal(dbHealth.status, 200);
    assert.equal(dbHealth.body.status, "CONNECTED");

    const corsRes = await fetch(`${base}/products`, {
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:5174",
        "Access-Control-Request-Method": "POST"
      }
    });
    assert.equal(corsRes.status, 204);
    assert.equal(corsRes.headers.get("access-control-allow-origin"), "http://localhost:5174");

    const notFound = await api("/does-not-exist");
    assert.equal(notFound.status, 404);
  });

  it("registers customer, logs in customer & admin, and protects profile", async () => {
    tempEmail = `e2e.${Date.now()}@example.com`;
    const reg = await api("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "E2E Buyer",
        email: tempEmail,
        password: "Password123",
        companyName: "E2E Green Corp"
      })
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.body.user.role, "CUSTOMER");
    assert.equal(reg.body.user.password, undefined);
    customerToken = reg.body.token;

    const adminLogin = await api("/auth/admin/login", {
      method: "POST",
      body: JSON.stringify({
        email: "admin@ecogifts.com",
        password: process.env.SEED_ADMIN_PASSWORD || "Admin@12345"
      })
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.token;

    const profile = await api("/auth/profile", {
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    assert.equal(profile.status, 200);
    assert.equal(profile.body.data.email, tempEmail);
  });

  it("supports product catalog, AI search, custom hamper, quotation PDF & approval, order & cancel, and admin dashboard", async () => {
    // 1. Products
    const productsRes = await api("/products?limit=10");
    assert.equal(productsRes.status, 200);
    const chosen = productsRes.body.products.find((p) => p.stock >= 25);
    assert.ok(chosen);
    tempProductId = chosen.id;

    const invStart = await Inventory.findOne({ productId: tempProductId });
    originalAvailable = invStart.availableStock;
    originalReserved = invStart.reservedStock;

    // 2. AI Recommendations
    const aiRes = await api("/recommendations/search?query=eco+desk+gift");
    assert.equal(aiRes.status, 200);
    assert.ok(Array.isArray(aiRes.body.recommendations));

    // 3. Create Hamper
    const hamperRes = await api("/hampers", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        name: "E2E Eco Kit",
        items: [{ productId: tempProductId, quantity: 2 }]
      })
    });
    assert.equal(hamperRes.status, 201);
    tempHamperId = hamperRes.body.data.id;

    // 4. Generate Quotation -> Download PDF -> Approve
    const qRes = await api("/quotations/generate", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ hamperId: tempHamperId, hamperCount: 5 })
    });
    assert.equal(qRes.status, 201);
    const quotation = qRes.body.data;
    createdQuotationIds.push(quotation.id);

    const pdfRes = await api(`/quotations/${quotation.id}/pdf`, {
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.body.subarray(0, 5).toString(), "%PDF-");

    // Ordering before approval must fail
    const preApproveOrder = await api("/orders", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        quotationId: quotation.id,
        deliveryAddress: "100 Green Park, Bengaluru"
      })
    });
    assert.equal(preApproveOrder.status, 400);

    const approveRes = await api(`/quotations/${quotation.id}/approve`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.data.status, "APPROVED");

    // 5. Place Order -> Verify stock reserved -> Cancel -> Verify stock released
    const orderRes = await api("/orders", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        quotationId: quotation.id,
        deliveryAddress: "100 Green Park, Bengaluru"
      })
    });
    assert.equal(orderRes.status, 201);
    const order = orderRes.body.data;
    createdOrderIds.push(order.id);

    const invAfterOrder = await Inventory.findOne({ productId: tempProductId });
    assert.equal(invAfterOrder.availableStock, originalAvailable - 10);
    assert.equal(invAfterOrder.reservedStock, originalReserved + 10);

    const cancelRes = await api(`/orders/${order.id}/cancel`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    assert.equal(cancelRes.status, 200);

    const invAfterCancel = await Inventory.findOne({ productId: tempProductId });
    assert.equal(invAfterCancel.availableStock, originalAvailable);
    assert.equal(invAfterCancel.reservedStock, originalReserved);

    // 6. Admin Dashboard
    const dashRes = await api("/admin/dashboard", {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(dashRes.status, 200);
    assert.ok(dashRes.body.data.totalProducts >= 8);
  });
});
