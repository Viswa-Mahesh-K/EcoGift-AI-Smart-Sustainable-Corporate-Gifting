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
      .fillColor("#205c3b")
      .fontSize(20)
      .text("EcoGifts Sustainable Corporate Gifting", { align: "left" });
    doc
      .fillColor("#555555")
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
    const taxableAmount = Number(quotation.subtotal || 0) - Number(quotation.discount || 0);
    let summaryY = rowY + 16;

    const addSummaryRow = (label, value, bold = false) => {
      doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(bold ? 11 : 10);
      doc.text(label, 310, summaryY, { width: 130, align: "right" });
      doc.text(value, 450, summaryY, { width: 95, align: "right" });
      summaryY += 18;
    };

    addSummaryRow("Subtotal:", formatCurrency(quotation.subtotal));
    addSummaryRow("Bulk Discount:", `- ${formatCurrency(quotation.discount)}`);
    addSummaryRow("Taxable Amount:", formatCurrency(taxableAmount));
    addSummaryRow("GST (18%):", formatCurrency(quotation.taxAmount));
    addSummaryRow("Grand Total:", formatCurrency(quotation.grandTotal), true);

    // Terms & Conditions
    doc.moveDown(2);
    doc.x = 50;
    doc.fillColor("#205c3b").font("Helvetica-Bold").fontSize(11).text("Terms & Conditions");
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
