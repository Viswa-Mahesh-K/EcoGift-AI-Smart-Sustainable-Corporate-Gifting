import assert from "node:assert/strict";
import { describe, it } from "node:test";
import requestHandlerApp from "../src/app.js";
import {
  ORDER_STATUSES,
  Order,
  Product,
  QUOTATION_STATUSES,
  Quotation,
  User
} from "../src/models/index.js";
import { calculateQuotationPricing } from "../src/services/pricingService.js";
import { generateOrderInvoicePDF, generateQuotationPDF } from "../src/utils/generatePDF.js";

describe("Enhanced Platform Unit & Schema Verification", () => {
  it("calculates quotation pricing with customization charges, bulk discounts, GST, and delivery", () => {
    const pricing = calculateQuotationPricing(
      [
        { unitPrice: 300, quantity: 100 },
        { unitPrice: 150, quantity: 100 },
        { unitPrice: 50, quantity: 100 }
      ],
      { customizationCharge: 2000, deliveryCharge: 500 }
    );

    assert.equal(pricing.itemsSubtotal, 50000);
    assert.equal(pricing.customizationCharge, 2000);
    assert.equal(pricing.subtotal, 52000);
    assert.equal(pricing.discountRate, 0.12);
    assert.equal(pricing.discount, 6000);
    assert.equal(pricing.taxableAmount, 46000);
    assert.equal(pricing.taxAmount, 8280);
    assert.equal(pricing.deliveryCharge, 500);
    assert.equal(pricing.grandTotal, 54780);
  });

  it("generates valid PDF buffers for both Quotations and Order Tax Invoices", async () => {
    const qtnPdf = await generateQuotationPDF(
      {
        quotationNumber: "QTN-20261215-ABC123",
        version: 1,
        status: "SENT",
        createdAt: new Date(),
        validUntil: new Date(Date.now() + 86400000 * 15),
        items: [{ productName: "Bamboo Flask", quantity: 50, unitPrice: 500, totalPrice: 25000 }],
        subtotal: 26000,
        customizationCharge: 1000,
        discount: 2000,
        taxAmount: 4320,
        deliveryCharge: 0,
        grandTotal: 28320
      },
      { name: "Ananya Rao", email: "ananya@technova.in", companyName: "TechNova" }
    );
    assert.equal(qtnPdf.subarray(0, 5).toString(), "%PDF-");

    const invPdf = await generateOrderInvoicePDF(
      {
        orderNumber: "ORD-20261215-XYZ999",
        status: "CONFIRMED",
        paymentStatus: "PAID",
        createdAt: new Date(),
        deliveryAddress: "100 MG Road, Bengaluru",
        items: [{ productName: "Bamboo Flask", quantity: 50, unitPrice: 500, totalPrice: 25000 }],
        subtotal: 25000,
        discount: 2000,
        packagingCharge: 149,
        taxAmount: 4140,
        totalAmount: 27289
      },
      { name: "Ananya Rao", email: "ananya@technova.in", companyName: "TechNova" }
    );
    assert.equal(invPdf.subarray(0, 5).toString(), "%PDF-");
  });

  it("supports required Order statuses, Quotation statuses, User fields, and Product sustainability fields", async () => {
    for (const st of ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"]) {
      assert.ok(ORDER_STATUSES.includes(st), `Missing order status ${st}`);
    }
    for (const qst of ["DRAFT", "PENDING", "SENT", "APPROVED", "REJECTED", "REVISION_REQUESTED", "EXPIRED"]) {
      assert.ok(QUOTATION_STATUSES.includes(qst), `Missing quotation status ${qst}`);
    }

    const buyer = new User({
      name: "Buyer One",
      email: "buyer@corp.com",
      password: "hashedpassword",
      role: "BUYER",
      companyName: "Corp",
      companyAddress: "123 Park St"
    });
    await buyer.validate();
    assert.equal(buyer.companyAddress, "123 Park St");

    const seller = new User({
      name: "Seller One",
      email: "seller@eco.com",
      password: "hashedpassword",
      role: "SELLER",
      businessName: "Eco Studio",
      businessAddress: "45 Craft Ave",
      productCategory: "Eco Deskware",
      sellerStatus: "PENDING"
    });
    await seller.validate();
    assert.equal(seller.sellerStatus, "PENDING");
    assert.equal(seller.productCategory, "Eco Deskware");

    const prod = new Product({
      categoryId: buyer._id,
      category: "Eco Deskware",
      name: "Bamboo Pen Set",
      price: 350,
      isEcoFriendly: true,
      isReusable: true,
      isBiodegradable: true,
      certification: "FSC Certified"
    });
    await prod.validate();
    assert.equal(prod.isReusable, true);
    assert.equal(prod.isBiodegradable, true);
    assert.equal(prod.certification, "FSC Certified");

    const qtn = new Quotation({
      quotationNumber: "QTN-UNIT-1",
      userId: buyer._id,
      items: [{ productId: prod._id, productName: prod.name, quantity: 10, unitPrice: 350, totalPrice: 3500 }],
      subtotal: 3500,
      customizationCharge: 200,
      deliveryCharge: 0,
      discount: 0,
      taxAmount: 666,
      grandTotal: 4366,
      validUntil: new Date(Date.now() + 86400000)
    });
    await qtn.validate();

    const ord = new Order({
      orderNumber: "ORD-UNIT-1",
      userId: buyer._id,
      deliveryAddress: "100 MG Road, Bengaluru",
      items: [{ productId: prod._id, productName: prod.name, quantity: 10, unitPrice: 350, totalPrice: 3500 }],
      totalAmount: 4130,
      status: "OUT_FOR_DELIVERY"
    });
    await ord.validate();
  });

  it("enforces authentication on protected routes and serves health check", async () => {
    const server = requestHandlerApp.listen(0);
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}/api`;
    try {
      const health = await fetch(`${base}/health`);
      assert.equal(health.status, 200);
      const healthJson = await health.json();
      assert.equal(healthJson.status, "OK");

      const unauthCart = await fetch(`${base}/buyer/cart`);
      assert.equal(unauthCart.status, 401);

      const unauthSellerOrders = await fetch(`${base}/seller/orders`);
      assert.equal(unauthSellerOrders.status, 401);

      const unauthAdminDash = await fetch(`${base}/admin/dashboard`);
      assert.equal(unauthAdminDash.status, 401);
    } finally {
      server.close();
    }
  });
});
