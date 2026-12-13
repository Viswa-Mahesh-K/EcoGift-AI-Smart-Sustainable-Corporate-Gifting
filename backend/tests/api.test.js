import "dotenv/config";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { after, before, describe, it } from "node:test";
import app from "../src/app.js";
import { closeDB, connectDB } from "../src/config/db.js";
import { verifyRazorpaySignature } from "../src/config/razorpay.js";
import {
  Cart,
  Company,
  GiftCustomization,
  GiftMemory,
  Hamper,
  Inventory,
  InventoryMovement,
  Negotiation,
  Notification,
  Order,
  Payment,
  Payout,
  Product,
  ProductCustomization,
  Quotation,
  RecommendationHistory,
  ReturnRequest,
  ScheduledGift,
  SellerEarning,
  ShoppingRoom,
  User
} from "../src/models/index.js";
import { runDueScheduledGiftSweep } from "../src/services/schedulerService.js";
import {
  calculateCommissionBreakdown,
  verifyAndRecordRazorpayPayment
} from "../src/services/paymentService.js";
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

  it("calculates platform commission and seller net earnings accurately", () => {
    const breakdown = calculateCommissionBreakdown(1000, 0.1);
    assert.equal(breakdown.grossAmount, 1000);
    assert.equal(breakdown.commissionRate, 0.1);
    assert.equal(breakdown.commissionAmount, 100);
    assert.equal(breakdown.netEarning, 900);
  });

  it("verifies Razorpay HMAC-SHA256 signatures and rejects tampered payloads", () => {
    const testSecret = "rzp_test_secret_123456";
    const rzpOrderId = "order_TestABC123";
    const rzpPaymentId = "pay_TestXYZ789";
    const validSig = crypto
      .createHmac("sha256", testSecret)
      .update(`${rzpOrderId}|${rzpPaymentId}`)
      .digest("hex");

    assert.equal(
      verifyRazorpaySignature({
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPaymentId,
        razorpaySignature: validSig,
        secretOverride: testSecret
      }),
      true
    );

    assert.equal(
      verifyRazorpaySignature({
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPaymentId,
        razorpaySignature: "tampered_signature_hex",
        secretOverride: testSecret
      }),
      false
    );
  });
});

const mongoConfigured = Boolean(
  process.env.MONGO_URI ||
  process.env.MONGODB_URI ||
  process.env.DATABASE_URL
);

describe("End-to-End API Integration Tests", {
  skip: mongoConfigured ? false : "MONGO_URI / MONGODB_URI is not configured"
}, () => {
  let server;
  let base;
  let customerToken;
  let adminToken;
  let sellerToken;
  let tempEmail;
  let tempSellerEmail;
  let tempSellerId;
  let tempBuyerId;
  let tempSellerProductId;
  let tempHamperId;
  let tempProductId;
  let originalAvailable;
  let originalReserved;
  const createdQuotationIds = [];
  const createdOrderIds = [];
  const createdPayoutIds = [];
  const createdCustomizationIds = [];
  const createdNegotiationIds = [];
  const createdReturnIds = [];
  const createdRoomIds = [];
  const createdScheduledIds = [];
  const createdMemoryIds = [];
  const createdGiftCustomIds = [];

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
    if (createdPayoutIds.length) {
      await Payout.deleteMany({ _id: { $in: createdPayoutIds } });
    }
    if (createdReturnIds.length) {
      await ReturnRequest.deleteMany({ _id: { $in: createdReturnIds } });
    }
    if (createdNegotiationIds.length) {
      await Negotiation.deleteMany({ _id: { $in: createdNegotiationIds } });
    }
    if (createdCustomizationIds.length) {
      await ProductCustomization.deleteMany({ _id: { $in: createdCustomizationIds } });
    }
    if (createdRoomIds.length) {
      await ShoppingRoom.deleteMany({ _id: { $in: createdRoomIds } });
    }
    if (createdScheduledIds.length) {
      await ScheduledGift.deleteMany({ _id: { $in: createdScheduledIds } });
    }
    if (createdMemoryIds.length) {
      await GiftMemory.deleteMany({ _id: { $in: createdMemoryIds } });
    }
    if (createdGiftCustomIds.length) {
      await GiftCustomization.deleteMany({ _id: { $in: createdGiftCustomIds } });
    }
    if (createdOrderIds.length) {
      await SellerEarning.deleteMany({ orderId: { $in: createdOrderIds } });
      await Payment.deleteMany({ orderId: { $in: createdOrderIds } });
      await InventoryMovement.deleteMany({ orderId: { $in: createdOrderIds } });
      await Order.deleteMany({ _id: { $in: createdOrderIds } });
    }
    if (createdQuotationIds.length) {
      await Quotation.deleteMany({ _id: { $in: createdQuotationIds } });
    }
    if (tempHamperId) {
      await Hamper.deleteOne({ _id: tempHamperId });
    }
    if (tempSellerProductId) {
      await InventoryMovement.deleteMany({ productId: tempSellerProductId });
      await Inventory.deleteOne({ productId: tempSellerProductId });
      await Product.deleteOne({ _id: tempSellerProductId });
    }
    const userIdsToClean = [tempBuyerId, tempSellerId].filter(Boolean);
    if (userIdsToClean.length) {
      await Notification.deleteMany({ userId: { $in: userIdsToClean } });
      await Cart.deleteMany({ userId: { $in: userIdsToClean } });
    }
    if (tempEmail) {
      await User.deleteOne({ email: tempEmail });
      await Company.deleteOne({ companyName: "E2E Green Corp" });
    }
    if (tempSellerEmail) {
      await User.deleteOne({ email: tempSellerEmail });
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
    assert.equal(reg.body.user.role, "BUYER");
    assert.equal(reg.body.user.password, undefined);
    customerToken = reg.body.token;
    tempBuyerId = reg.body.user.id;

    tempSellerEmail = `e2e.seller.${Date.now()}@example.com`;
    const sellerReg = await api("/auth/register/seller", {
      method: "POST",
      body: JSON.stringify({
        name: "E2E Seller",
        businessName: "E2E Eco Studio",
        email: tempSellerEmail,
        password: "Password123"
      })
    });
    assert.equal(sellerReg.status, 201);
    assert.equal(sellerReg.body.user.role, "SELLER");
    sellerToken = sellerReg.body.token;
    tempSellerId = sellerReg.body.user.id;

    const adminLogin = await api("/auth/admin/login", {
      method: "POST",
      body: JSON.stringify({
        email: "admin@ecogifts.com",
        password: process.env.SEED_ADMIN_PASSWORD || "Admin@12345"
      })
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.token;

    // RBAC checks: Buyer & Seller blocked from Admin; Buyer blocked from Seller
    const buyerToAdmin = await api("/admin/dashboard", {
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    assert.equal(buyerToAdmin.status, 403);

    const sellerToAdmin = await api("/admin/dashboard", {
      headers: { Authorization: `Bearer ${sellerToken}` }
    });
    assert.equal(sellerToAdmin.status, 403);

    const buyerToSeller = await api("/seller/dashboard", {
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    assert.equal(buyerToSeller.status, 403);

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

  it("enforces Seller submission -> Admin reject/approve -> Buyer storefront visibility -> Direct Checkout -> Payment & Commission -> Manual Payout", async () => {
    // 1. Seller submits a product -> starts as PENDING
    const createRes = await api("/products", {
      method: "POST",
      headers: { Authorization: `Bearer ${sellerToken}` },
      body: JSON.stringify({
        name: `E2E Artisan Bamboo Coaster Set ${Date.now()}`,
        category: "Eco Deskware",
        price: 500,
        stock: 25,
        material: "Bamboo",
        sustainabilityScore: 92,
        images: ["https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800"]
      })
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.product.approvalStatus, "PENDING");
    tempSellerProductId = createRes.body.product.id;

    // Public storefront must NOT show PENDING products
    const publicHidden = await api(`/products/${tempSellerProductId}`);
    assert.equal(publicHidden.status, 404);

    // 2. Admin rejects with reason -> Seller sees reason -> Resubmits -> Admin approves
    const rejectRes = await api(`/admin/products/${tempSellerProductId}/reject`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ rejectionReason: "Add packaging dimensions" })
    });
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.body.product.approvalStatus, "REJECTED");

    const resubmitRes = await api(`/products/${tempSellerProductId}/resubmit`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${sellerToken}` }
    });
    assert.equal(resubmitRes.status, 200);
    assert.equal(resubmitRes.body.product.approvalStatus, "PENDING");

    // Approving product before seller is approved must return 400
    const prematureApprove = await api(`/admin/products/${tempSellerProductId}/approve`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(prematureApprove.status, 400);

    // Admin approves the Seller registration first
    const approveSellerRes = await api(`/admin/sellers/${tempSellerId}/approve`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(approveSellerRes.status, 200);
    assert.equal(approveSellerRes.body.seller.sellerStatus, "APPROVED");

    const approveRes = await api(`/admin/products/${tempSellerProductId}/approve`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.product.approvalStatus, "APPROVED");

    // Public storefront NOW exposes APPROVED product
    const publicVisible = await api(`/products/${tempSellerProductId}`);
    assert.equal(publicVisible.status, 200);
    assert.equal(publicVisible.body.product.id, tempSellerProductId);

    // 3. Buyer places direct checkout order for 2 units (gross item = ₹1000)
    const checkoutRes = await api("/orders/checkout", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        items: [{ productId: tempSellerProductId, quantity: 2 }],
        deliveryAddress: "42 Eco Park, Bengaluru 560001"
      })
    });
    assert.equal(checkoutRes.status, 201);
    const directOrder = checkoutRes.body.order;
    createdOrderIds.push(directOrder.id);
    assert.equal(directOrder.paymentStatus, "PENDING");

    // 4. Verify signature & record payment + seller earnings atomically
    const buyerUser = await User.findById(tempBuyerId);
    const testSecret = "e2e_test_rzp_secret";
    const rzpOrderId = `order_e2e_${Date.now()}`;
    const rzpPaymentId = `pay_e2e_${Date.now()}`;
    const rzpSig = crypto
      .createHmac("sha256", testSecret)
      .update(`${rzpOrderId}|${rzpPaymentId}`)
      .digest("hex");

    const verified = await verifyAndRecordRazorpayPayment({
      orderId: directOrder.id,
      razorpayOrderId: rzpOrderId,
      razorpayPaymentId: rzpPaymentId,
      razorpaySignature: rzpSig,
      user: buyerUser,
      secretOverride: testSecret
    });
    assert.equal(verified.order.paymentStatus, "PAID");
    assert.equal(verified.order.status, "CONFIRMED");
    assert.equal(verified.earningsCount, 1);

    // Duplicate verification for same order must throw 409
    await assert.rejects(
      () =>
        verifyAndRecordRazorpayPayment({
          orderId: directOrder.id,
          razorpayOrderId: rzpOrderId,
          razorpayPaymentId: rzpPaymentId,
          razorpaySignature: rzpSig,
          user: buyerUser,
          secretOverride: testSecret
        }),
      (err) => err.statusCode === 409
    );

    // 5. Seller checks earnings & requests payout -> Admin marks paid -> Duplicate blocked
    const earnRes = await api("/seller/earnings", {
      headers: { Authorization: `Bearer ${sellerToken}` }
    });
    assert.equal(earnRes.status, 200);
    assert.equal(earnRes.body.summary.totalGrossSales, 1000);
    assert.equal(earnRes.body.summary.pendingBalance, 900);

    const payoutReq = await api("/seller/payouts/request", {
      method: "POST",
      headers: { Authorization: `Bearer ${sellerToken}` },
      body: JSON.stringify({ paymentMode: "UPI" })
    });
    assert.equal(payoutReq.status, 201);
    const payoutId = payoutReq.body.payout.id;
    createdPayoutIds.push(payoutId);

    const payApprove = await api(`/admin/payouts/${payoutId}/pay`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ transferReference: "UTR-TEST-987654", paymentMode: "UPI" })
    });
    assert.equal(payApprove.status, 200);
    assert.equal(payApprove.body.payout.status, "PAID");

    // Duplicate payout completion must return 409
    const dupPay = await api(`/admin/payouts/${payoutId}/pay`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ transferReference: "UTR-DUP-111" })
    });
    assert.equal(dupPay.status, 409);
  });

  it("supports all 15 ecosystem features: AI Detective/Moods/Shopper/Compatibility/Emotion, Eco, Customizations, Negotiations, Returns, Rooms, Scheduler, Memories, Seller AI & OpenAPI", async () => {
    // OpenAPI spec
    const docsRes = await api("/docs.json");
    assert.equal(docsRes.status, 200);
    assert.ok(docsRes.body.paths["/api/ai/gift-detective"]);

    // Feature 1, 3, 5, 7, 9, 15
    const detective = await api("/ai/gift-detective", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ recipient: "Mother", occasion: "Birthday", interests: "tea wellness", budgetMax: 3000 })
    });
    assert.equal(detective.status, 200);
    assert.ok(detective.body.recommendations.length >= 1);

    const moods = await api("/ai/moods", {
      method: "POST",
      body: JSON.stringify({ moods: ["Happiness", "Relaxation"] })
    });
    assert.equal(moods.status, 200);
    assert.equal(moods.body.collections.length, 2);

    const assistant = await api("/ai/assistant", {
      method: "POST",
      body: JSON.stringify({ message: "I need a birthday gift for my mother under ₹1500" })
    });
    assert.equal(assistant.status, 200);
    assert.equal(assistant.body.requiresConfirmationForCart, true);

    const compat = await api("/ai/compatibility", {
      method: "POST",
      body: JSON.stringify({ productIds: [tempProductId, tempSellerProductId] })
    });
    assert.equal(compat.status, 200);
    assert.ok(Array.isArray(compat.body.pairs));

    const emotion = await api("/ai/emotion-score", {
      method: "POST",
      body: JSON.stringify({
        productIds: [tempProductId, tempSellerProductId],
        occasion: "Birthday",
        personalizationText: "Happy Birthday to an amazing colleague!"
      })
    });
    assert.equal(emotion.status, 200);
    assert.ok(emotion.body.score > 0 && emotion.body.score <= 100);
    assert.ok(/not a scientifically measured/i.test(emotion.body.disclaimer));

    const eco = await api(`/products/${tempSellerProductId}/sustainability`);
    assert.equal(eco.status, 200);
    assert.ok(eco.body.sustainability.packagingInfo);

    // Feature 8: 3D Product Customization
    const custRes = await api("/customizations", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        productId: tempSellerProductId,
        colorHex: "#1e1b4b",
        customName: "Aarav",
        customText: "Thank you!"
      })
    });
    assert.equal(custRes.status, 201);
    createdCustomizationIds.push(custRes.body.customization.id);

    // Feature 10: Smart Price Negotiation (reject lowball < 70%, accept seller counter)
    const lowOffer = await api("/negotiations", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ productId: tempSellerProductId, quantity: 2, offerPrice: 100 })
    });
    assert.equal(lowOffer.status, 400);

    const validOffer = await api("/negotiations", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ productId: tempSellerProductId, quantity: 2, offerPrice: 400 })
    });
    assert.equal(validOffer.status, 201);
    const negId = validOffer.body.negotiation.id;
    createdNegotiationIds.push(negId);

    const counterRes = await api(`/negotiations/${negId}/respond`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${sellerToken}` },
      body: JSON.stringify({ action: "COUNTER", counterPrice: 450 })
    });
    assert.equal(counterRes.status, 200);
    assert.equal(counterRes.body.negotiation.status, "COUNTERED");

    const buyerAccept = await api(`/negotiations/${negId}/buyer-respond`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ action: "ACCEPT" })
    });
    assert.equal(buyerAccept.status, 200);
    assert.equal(buyerAccept.body.negotiation.finalAgreedPrice, 450);

    // Feature 12: Smart Return Request (buyer submits, buyer blocked from admin process -> 403, admin approves)
    const targetOrderId = createdOrderIds[createdOrderIds.length - 1];
    const retRes = await api("/returns", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        orderId: targetOrderId,
        productId: tempSellerProductId,
        reason: "DAMAGED",
        description: "Outer bamboo corner cracked during transit."
      })
    });
    assert.equal(retRes.status, 201);
    const retId = retRes.body.returnRequest.id;
    createdReturnIds.push(retId);

    const unauthAdminProcess = await api(`/returns/${retId}/process`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ status: "REFUND_PROCESSED", resolutionType: "REFUND" })
    });
    assert.equal(unauthAdminProcess.status, 403);

    const adminProcess = await api(`/returns/${retId}/process`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: "REPLACEMENT_DISPATCHED", resolutionType: "REPLACEMENT" })
    });
    assert.equal(adminProcess.status, 200);

    // Feature 4: Collaborative Room + Vote + Split Checkout
    const roomRes = await api("/rooms", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ title: "E2E Office Celebration Room" })
    });
    assert.equal(roomRes.status, 201);
    const room = roomRes.body.room;
    createdRoomIds.push(room.id);

    const addRoomItem = await api(`/rooms/${room.id}/items`, {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ productId: tempSellerProductId, quantity: 1 })
    });
    assert.equal(addRoomItem.status, 200);

    const splitRes = await api(`/rooms/${room.id}/split-checkout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ deliveryAddress: "88 Eco Avenue, Bengaluru" })
    });
    assert.equal(splitRes.status, 201);
    createdOrderIds.push(splitRes.body.order.id);

    // Feature 6: Scheduled Gift + Background Reminder Sweep
    const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const schedRes = await api("/scheduled-gifts", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        recipientName: "Kavya",
        occasion: "Birthday",
        scheduledDate: futureDate,
        reminderDaysBefore: 3,
        deliveryAddress: "12 Rose Lane, Chennai",
        items: [{ productId: tempSellerProductId, quantity: 1 }]
      })
    });
    assert.equal(schedRes.status, 201);
    createdScheduledIds.push(schedRes.body.scheduledGift.id);
    const sweep = await runDueScheduledGiftSweep(new Date());
    assert.ok(sweep.remindersDispatched >= 1);

    // Feature 13: Digital Gift Memory Vault + Shared Link
    const memRes = await api("/memories", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        title: "First Sustainability Award",
        recipientName: "Kavya",
        occasion: "Appreciation",
        personalMessage: "Thank you for leading green initiatives!"
      })
    });
    assert.equal(memRes.status, 201);
    const memId = memRes.body.memory.id;
    createdMemoryIds.push(memId);

    const shareRes = await api(`/memories/${memId}/share`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ isPublicShared: true })
    });
    assert.equal(shareRes.status, 200);
    const sharedView = await api(`/memories/shared/${shareRes.body.memory.shareToken}`);
    assert.equal(sharedView.status, 200);

    // Feature 11 & 14: Seller AI Story & Growth Advisor + Admin AI Monitoring
    const storyRes = await api("/seller/ai/story", {
      method: "POST",
      headers: { Authorization: `Bearer ${sellerToken}` },
      body: JSON.stringify({ name: "Bamboo Coaster", category: "Eco Deskware", material: "Bamboo", price: 500 })
    });
    assert.equal(storyRes.status, 200);
    assert.ok(storyRes.body.story);

    const growthRes = await api("/seller/growth-advisor", {
      headers: { Authorization: `Bearer ${sellerToken}` }
    });
    assert.equal(growthRes.status, 200);
    assert.ok(Array.isArray(growthRes.body.suggestions));

    const aiMonitor = await api("/admin/ai-activity", {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(aiMonitor.status, 200);
    assert.ok(aiMonitor.body.totalRecommendations >= 1);
  });

  it("enforces strict 3-role RBAC + Gift Box Customization + Surprise Reveal Link + Order Persistence", async () => {
    // 1. Strict 3-Role RBAC Isolation: Admin cannot invoke Buyer or Seller routes
    const adminOnSeller = await api("/seller/orders", {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(adminOnSeller.status, 403);

    const adminOnBuyerCart = await api("/buyer/cart", {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(adminOnBuyerCart.status, 403);

    const sellerOnBuyerCustom = await api("/gift-customizer", {
      method: "POST",
      headers: { Authorization: `Bearer ${sellerToken}` },
      body: JSON.stringify({ items: [{ productId: tempSellerProductId, quantity: 1 }] })
    });
    assert.equal(sellerOnBuyerCustom.status, 403);

    // 2. AI Gift Wrapping Designer suggestion
    const aiWrapRes = await api("/gift-customizer/ai-suggest", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ occasion: "Mother's Day", recipientName: "Dear Mom" })
    });
    assert.equal(aiWrapRes.status, 200);
    assert.ok(aiWrapRes.body.suggestion?.boxColor);
    assert.ok(aiWrapRes.body.suggestion?.ribbonColor);

    // 3. Box size validation rejects SMALL for > 3 units
    const badSizeRes = await api("/gift-customizer", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        items: [{ productId: tempSellerProductId, quantity: 4 }],
        boxSize: "SMALL"
      })
    });
    assert.equal(badSizeRes.status, 400);

    // 4. Create valid Gift Customization BEFORE checkout with Surprise Reveal future lock + saveToLibrary
    const futureReveal = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const customCreate = await api("/gift-customizer", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        items: [{ productId: tempSellerProductId, quantity: 2 }],
        designName: "E2E Mother's Day Rose Box",
        saveToLibrary: true,
        boxColor: "#ec4899",
        ribbonColor: "#fbbf24",
        wrapStyle: "Floral",
        boxSize: "SMALL",
        occasion: "Mother's Day",
        recipientName: "Dear Mom",
        senderName: "Viswa",
        greetingTitle: "For Dear Mom",
        greetingMessage: "Thank you for everything!",
        cardStyle: "BOTANICAL",
        fontStyle: "SCRIPT",
        decorations: ["Flowers", "Hearts"],
        surpriseReveal: {
          enabled: true,
          teaserMessage: "Open on Sunday!",
          revealDate: futureReveal
        }
      })
    });
    assert.equal(customCreate.status, 201);
    const giftCustom = customCreate.body.customization;
    createdGiftCustomIds.push(giftCustom.id);
    assert.equal(giftCustom.packagingCharge, 157); // 49 (SMALL) + 30 (Floral) + 49 (deco) + 29 (card)
    assert.ok(giftCustom.shareToken);

    // Gift Design Library returns saved design
    const libRes = await api("/gift-customizer/designs", {
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    assert.equal(libRes.status, 200);
    assert.ok(libRes.body.designs.some((d) => d.id === giftCustom.id));

    // Recipient Public Preview hides products when locked in future & NEVER exposes buyer email
    const publicPreview = await api(`/gift-customizer/preview/${giftCustom.shareToken}`);
    assert.equal(publicPreview.status, 200);
    assert.equal(publicPreview.body.preview.productsHiddenBySurprise, true);
    assert.deepEqual(publicPreview.body.preview.productSnapshots, []);
    assert.equal(publicPreview.body.preview.buyerId, undefined);
    assert.equal(publicPreview.body.preview.email, undefined);

    // Assigned Seller & Admin CAN view the gift customization (for packing / support)
    const sellerViewCustom = await api(`/gift-customizer/${giftCustom.id}`, {
      headers: { Authorization: `Bearer ${sellerToken}` }
    });
    assert.equal(sellerViewCustom.status, 200);
    const adminViewCustom = await api(`/gift-customizer/${giftCustom.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(adminViewCustom.status, 200);

    // 5. Place Direct Order attaching giftCustomizationId -> persists packagingCharge & snapshot on Order
    const customizedOrderRes = await api("/orders/checkout", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        items: [{ productId: tempSellerProductId, quantity: 2 }],
        deliveryAddress: "14 Blossom Street, Coimbatore",
        giftCustomizationId: giftCustom.id
      })
    });
    assert.equal(customizedOrderRes.status, 201);
    const custOrder = customizedOrderRes.body.order;
    createdOrderIds.push(custOrder.id);
    assert.equal(custOrder.packagingCharge, 157);
    assert.equal(custOrder.giftCustomizationSnapshot?.recipientName, "Dear Mom");
    assert.equal(custOrder.giftCustomizationSnapshot?.wrapStyle, "Floral");
    assert.ok(custOrder.totalAmount > 1000);

    // Verify Seller sees giftCustomizationSnapshot on their Seller Orders endpoint
    const sellerOrdersRes = await api("/seller/orders", {
      headers: { Authorization: `Bearer ${sellerToken}` }
    });
    assert.equal(sellerOrdersRes.status, 200);
    const matchedOrder = sellerOrdersRes.body.orders.find((o) => o.id === custOrder.id);
    assert.ok(matchedOrder);
    assert.equal(matchedOrder.giftCustomizationSnapshot?.greetingMessage, "Thank you for everything!");
  });
});
