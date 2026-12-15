import {
  adminUpdateQuotationStatus,
  approveQuotation,
  createQuotation,
  getQuotationDetails,
  listQuotations,
  rejectQuotation,
  requestQuotationRevision,
  sellerRespondToQuotation
} from "../services/quotationService.js";
import { Company } from "../models/index.js";
import {
  isEmailConfigured,
  sendQuotationApprovedEmail,
  sendQuotationCreatedEmail
} from "../utils/emailService.js";
import { generateQuotationPDF } from "../utils/generatePDF.js";

/**
 * POST /api/quotations | POST /api/quotations/generate
 * Generate a quotation with backend bulk discounts, GST, and locked price snapshots.
 */
export const generateQuotation = async (req, res) => {
  const { quotation, pricing } = await createQuotation({
    user: req.user,
    payload: req.body
  });

  const quotationJson = quotation.toJSON();

  if (isEmailConfigured()) {
    const company = req.user.companyId
      ? await Company.findById(req.user.companyId)
      : null;
    const pdfBuffer = await generateQuotationPDF(
      quotationJson,
      req.user.toJSON(),
      company ? company.toJSON() : null
    );
    await sendQuotationCreatedEmail({ user: req.user, quotation: quotationJson, pdfBuffer });
  } else {
    await sendQuotationCreatedEmail({ user: req.user, quotation: quotationJson });
  }

  res.status(201).json({
    success: true,
    message: "Quotation generated successfully.",
    quotation: quotationJson,
    pricing,
    data: quotationJson
  });
};

/**
 * GET /api/quotations | GET /api/quotations/my
 * List the customer's quotations (admins can pass ?all=true).
 */
export const getMyQuotations = async (req, res) => {
  const includeAll = req.query.all === "true";
  const items = await listQuotations({ user: req.user, includeAll });

  res.status(200).json({
    success: true,
    content: items,
    quotations: items,
    data: {
      quotations: items
    }
  });
};

/**
 * GET /api/quotations/:id
 * Retrieve a single quotation with customer and company details.
 */
export const getQuotationById = async (req, res) => {
  const { quotation, customer, company } = await getQuotationDetails({
    quotationId: req.params.id,
    user: req.user
  });

  const quotationJson = quotation.toJSON();
  if (customer) quotationJson.customer = customer.toJSON();
  if (company) quotationJson.company = company.toJSON();

  res.status(200).json({
    success: true,
    quotation: quotationJson,
    data: quotationJson
  });
};

/**
 * PATCH /api/quotations/:id/approve | PUT /api/quotations/:id/accept
 * Customer separately approves their quotation before placing an order.
 */
export const handleApproveQuotation = async (req, res) => {
  const quotation = await approveQuotation({
    quotationId: req.params.id,
    user: req.user
  });

  const quotationJson = quotation.toJSON();
  await sendQuotationApprovedEmail({ user: req.user, quotation: quotationJson });

  res.status(200).json({
    success: true,
    message: "Quotation approved successfully. You can now place a bulk order.",
    quotation: quotationJson,
    data: quotationJson
  });
};

/**
 * PATCH /api/quotations/:id/reject | PUT /api/quotations/:id/reject
 * Customer rejects a quotation.
 */
export const handleRejectQuotation = async (req, res) => {
  const quotation = await rejectQuotation({
    quotationId: req.params.id,
    user: req.user,
    reason: req.body?.reason || req.body?.notes || ""
  });

  const quotationJson = quotation.toJSON();

  res.status(200).json({
    success: true,
    message: "Quotation rejected.",
    quotation: quotationJson,
    data: quotationJson
  });
};

/**
 * PATCH /api/quotations/:id/revision | PUT /api/quotations/:id/revision
 * Request a revision and generate a new versioned quotation.
 */
export const handleRequestRevision = async (req, res) => {
  const result = await requestQuotationRevision({
    quotationId: req.params.id,
    user: req.user,
    payload: req.body || {}
  });

  res.status(200).json({
    success: true,
    message: `Revision created (v${result.revisedQuotation.version}).`,
    quotation: result.revisedQuotation,
    previousQuotation: result.previousQuotation,
    data: result.revisedQuotation
  });
};

/**
 * PATCH /api/quotations/:id/status (Admin only)
 */
export const handleAdminUpdateQuotationStatus = async (req, res) => {
  const quotation = await adminUpdateQuotationStatus({
    quotationId: req.params.id,
    status: req.body.status,
    notes: req.body.notes || req.body.reason || ""
  });

  const quotationJson = quotation.toJSON();
  res.status(200).json({
    success: true,
    message: `Quotation status updated to ${quotationJson.status}.`,
    quotation: quotationJson,
    data: quotationJson
  });
};

/**
 * PATCH /api/quotations/:id/respond (Seller only)
 */
export const handleSellerRespondQuotation = async (req, res) => {
  const quotation = await sellerRespondToQuotation({
    quotationId: req.params.id,
    user: req.user,
    status: req.body.status,
    notes: req.body.notes || req.body.reason || ""
  });

  const quotationJson = quotation.toJSON();
  res.status(200).json({
    success: true,
    message: `Quotation response recorded (${quotationJson.status}).`,
    quotation: quotationJson,
    data: quotationJson
  });
};

/**
 * GET /api/quotations/:id/pdf
 * Download an official PDF quotation generated by PDFKit.
 */
export const downloadQuotationPDF = async (req, res) => {
  const { quotation, customer, company } = await getQuotationDetails({
    quotationId: req.params.id,
    user: req.user
  });

  const pdfBuffer = await generateQuotationPDF(
    quotation.toJSON(),
    customer ? customer.toJSON() : {},
    company ? company.toJSON() : null
  );

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="quotation-${quotation.quotationNumber}.pdf"`
  );
  res.setHeader("Content-Length", pdfBuffer.length);
  res.status(200).send(pdfBuffer);
};
