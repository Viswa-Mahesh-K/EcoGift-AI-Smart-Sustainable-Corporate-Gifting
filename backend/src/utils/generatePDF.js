import PDFDocument from "pdfkit";

const formatCurrency = (amount) => `INR ${Number(amount || 0).toFixed(2)}`;

const formatDate = (dateValue) => {
  if (!dateValue) return "N/A";
  return new Date(dateValue).toISOString().split("T")[0];
};

/**
 * Generate a corporate quotation PDF buffer using PDFKit.
 * Contains quotation metadata, company/customer info, line-item snapshots,
 * discount, taxable amount, GST, grand total, validity date, and terms.
 */
export const generateQuotationPDF = (quotation, customer = {}, company = null) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: "A4" });
    const chunks = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", (err) => reject(err));

    // Header
    doc
      .fillColor("#112138")
      .fontSize(20)
      .text("Corporate Impressions — Sustainable Corporate Gifting", { align: "left" });
    doc
      .fillColor("#9E7B3B")
      .fontSize(10)
      .text("Official B2B Corporate Quotation", { align: "left" })
      .moveDown(1);

    // Quotation Metadata Box
    const metaTop = doc.y;
    doc
      .fillColor("#111111")
      .fontSize(10)
      .text(`Quotation No: ${quotation.quotationNumber} (v${quotation.version || 1})`, 50, metaTop)
      .text(`Status: ${quotation.status}`, 350, metaTop)
      .text(`Issue Date: ${formatDate(quotation.createdAt)}`, 50, metaTop + 16)
      .text(`Valid Until: ${formatDate(quotation.validUntil)}`, 350, metaTop + 16);

    doc.moveDown(2.2);

    // Customer & Company Details
    doc.fillColor("#205c3b").fontSize(12).text("Prepared For", { underline: true });
    doc.moveDown(0.3);
    doc.fillColor("#222222").fontSize(10);
    doc.text(`Customer: ${customer.name || "Corporate Buyer"} (${customer.email || "N/A"})`);
    if (customer.phone) {
      doc.text(`Phone: ${customer.phone}`);
    }
    const companyName = company?.companyName || customer.companyName || "N/A";
    doc.text(`Company: ${companyName}`);
    if (company?.gstin) doc.text(`GSTIN: ${company.gstin}`);
    if (company?.address) doc.text(`Address: ${company.address}`);
    doc.moveDown(1.2);

    // Table Header
    const tableTop = doc.y;
    doc.fillColor("#205c3b").fontSize(10).font("Helvetica-Bold");
    doc.text("Product", 50, tableTop, { width: 230 });
    doc.text("Qty", 290, tableTop, { width: 55, align: "right" });
    doc.text("Unit Price", 355, tableTop, { width: 85, align: "right" });
    doc.text("Total", 450, tableTop, { width: 95, align: "right" });

    doc
      .moveTo(50, tableTop + 15)
      .lineTo(545, tableTop + 15)
      .strokeColor("#cccccc")
      .stroke();

    // Table Rows
    doc.font("Helvetica").fillColor("#222222");
    let rowY = tableTop + 24;

    for (const item of quotation.items || []) {
      if (rowY > 690) {
        doc.addPage();
        rowY = 50;
      }
      doc.text(item.productName, 50, rowY, { width: 230 });
      doc.text(String(item.quantity), 290, rowY, { width: 55, align: "right" });
      doc.text(formatCurrency(item.unitPrice), 355, rowY, { width: 85, align: "right" });
      doc.text(formatCurrency(item.totalPrice), 450, rowY, { width: 95, align: "right" });
      rowY += 22;
    }

    doc
      .moveTo(50, rowY + 4)
      .lineTo(545, rowY + 4)
      .strokeColor("#cccccc")
      .stroke();

    // Totals Breakdown
    const customizationCharge = Number(quotation.customizationCharge || 0);
    const deliveryCharge = Number(quotation.deliveryCharge || 0);
    const taxableAmount = Number(quotation.subtotal || 0) - Number(quotation.discount || 0);
    let summaryY = rowY + 16;

    const addSummaryRow = (label, value, bold = false) => {
      doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(bold ? 11 : 10);
      doc.text(label, 310, summaryY, { width: 130, align: "right" });
      doc.text(value, 450, summaryY, { width: 95, align: "right" });
      summaryY += 18;
    };

    addSummaryRow("Subtotal:", formatCurrency(quotation.subtotal));
    if (customizationCharge > 0) {
      addSummaryRow("Customization:", formatCurrency(customizationCharge));
    }
    addSummaryRow("Bulk Discount:", `- ${formatCurrency(quotation.discount)}`);
    addSummaryRow("Taxable Amount:", formatCurrency(taxableAmount));
    addSummaryRow("GST (18%):", formatCurrency(quotation.taxAmount));
    if (deliveryCharge > 0) {
      addSummaryRow("Delivery Charges:", formatCurrency(deliveryCharge));
    }
    addSummaryRow("Grand Total:", formatCurrency(quotation.grandTotal), true);

    // Terms & Conditions
    doc.moveDown(2);
    doc.x = 50;
    doc.fillColor("#112138").font("Helvetica-Bold").fontSize(11).text("Terms & Conditions");
    doc.moveDown(0.3);
    doc
      .fillColor("#444444")
      .font("Helvetica")
      .fontSize(9)
      .text(
        quotation.termsAndConditions ||
          "Valid until the expiry date listed above. Bulk order processing begins only after customer quotation approval."
      );

    doc.end();
  });
};

/**
 * Generate a GST tax invoice PDF for a placed order using PDFKit.
 */
export const generateOrderInvoicePDF = (order, customer = {}, company = null) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: "A4" });
    const chunks = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", (err) => reject(err));

    doc
      .fillColor("#112138")
      .fontSize(20)
      .text("Corporate Impressions — Tax Invoice", { align: "left" });
    doc
      .fillColor("#9E7B3B")
      .fontSize(10)
      .text("Official B2B Corporate Gifting Invoice", { align: "left" })
      .moveDown(1);

    const metaTop = doc.y;
    doc
      .fillColor("#111111")
      .fontSize(10)
      .text(`Invoice / Order No: ${order.orderNumber || order.id}`, 50, metaTop)
      .text(`Order Status: ${order.status || "PENDING"}`, 350, metaTop)
      .text(`Order Date: ${formatDate(order.createdAt)}`, 50, metaTop + 16)
      .text(`Payment Status: ${order.paymentStatus || "PENDING"}`, 350, metaTop + 16);

    doc.moveDown(2.2);

    doc.fillColor("#112138").fontSize(12).text("Billed & Shipped To", { underline: true });
    doc.moveDown(0.3);
    doc.fillColor("#222222").fontSize(10);
    doc.text(`Buyer: ${customer.name || order.customerName || "Corporate Buyer"} (${customer.email || "N/A"})`);
    if (customer.phone) doc.text(`Phone: ${customer.phone}`);
    const companyName = company?.companyName || customer.companyName || "N/A";
    doc.text(`Company: ${companyName}`);
    if (company?.gstin) doc.text(`GSTIN: ${company.gstin}`);
    doc.text(`Delivery Address: ${order.deliveryAddress || "N/A"}`);
    if (order.courierName || order.trackingNumber) {
      doc.text(`Courier / Tracking: ${order.courierName || "Standard"} ${order.trackingNumber ? `(${order.trackingNumber})` : ""}`);
    }
    doc.moveDown(1.2);

    const tableTop = doc.y;
    doc.fillColor("#112138").fontSize(10).font("Helvetica-Bold");
    doc.text("Product", 50, tableTop, { width: 230 });
    doc.text("Qty", 290, tableTop, { width: 55, align: "right" });
    doc.text("Unit Price", 355, tableTop, { width: 85, align: "right" });
    doc.text("Total", 450, tableTop, { width: 95, align: "right" });

    doc
      .moveTo(50, tableTop + 15)
      .lineTo(545, tableTop + 15)
      .strokeColor("#cccccc")
      .stroke();

    doc.font("Helvetica").fillColor("#222222");
    let rowY = tableTop + 24;

    for (const item of order.items || []) {
      if (rowY > 690) {
        doc.addPage();
        rowY = 50;
      }
      doc.text(item.productName, 50, rowY, { width: 230 });
      doc.text(String(item.quantity), 290, rowY, { width: 55, align: "right" });
      doc.text(formatCurrency(item.unitPrice), 355, rowY, { width: 85, align: "right" });
      doc.text(formatCurrency(item.totalPrice), 450, rowY, { width: 95, align: "right" });
      rowY += 22;
    }

    doc
      .moveTo(50, rowY + 4)
      .lineTo(545, rowY + 4)
      .strokeColor("#cccccc")
      .stroke();

    let summaryY = rowY + 16;
    const addRow = (label, value, bold = false) => {
      doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(bold ? 11 : 10);
      doc.text(label, 310, summaryY, { width: 130, align: "right" });
      doc.text(value, 450, summaryY, { width: 95, align: "right" });
      summaryY += 18;
    };

    const itemsSum = (order.items || []).reduce((s, i) => s + Number(i.totalPrice || 0), 0);
    addRow("Subtotal:", formatCurrency(order.subtotal || itemsSum));
    if (Number(order.discount || 0) > 0) {
      addRow("Bulk Discount:", `- ${formatCurrency(order.discount)}`);
    }
    if (Number(order.packagingCharge || 0) > 0) {
      addRow("Packaging & 3D Wrap:", formatCurrency(order.packagingCharge));
    }
    addRow("GST (18%):", formatCurrency(order.taxAmount || 0));
    addRow("Total Amount:", formatCurrency(order.totalAmount || itemsSum), true);

    doc.moveDown(2);
    doc.x = 50;
    doc.fillColor("#666666").font("Helvetica").fontSize(9).text(
      "This is a computer-generated corporate tax invoice from Corporate Impressions."
    );

    doc.end();
  });
};
