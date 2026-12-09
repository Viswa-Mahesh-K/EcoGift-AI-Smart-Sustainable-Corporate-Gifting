import { AppError } from "../middleware/errorMiddleware.js";
import { Company, User } from "../models/index.js";

/**
 * Ensure the requester is either ADMIN or belongs to the target company.
 */
const assertCompanyAccess = (reqUser, companyId) => {
  if (reqUser.role === "ADMIN") {
    return;
  }

  if (!reqUser.companyId || String(reqUser.companyId) !== String(companyId)) {
    throw new AppError("Access denied. You can only access your own company details.", 403);
  }
};

/**
 * POST /api/companies
 * Create a corporate company profile (admins can create any; customers link it if unassigned).
 */
export const createCompany = async (req, res) => {
  const {
    companyName,
    gstin = "",
    address = "",
    contactEmail = "",
    contactPhone = ""
  } = req.body;

  if (req.user.role !== "ADMIN" && req.user.companyId) {
    throw new AppError(
      "Your account is already linked to a company. Update your existing company instead.",
      409
    );
  }

  const company = await Company.create({
    companyName: companyName.trim(),
    gstin: gstin.trim().toUpperCase(),
    address: address.trim(),
    contactEmail: contactEmail.trim().toLowerCase(),
    contactPhone: contactPhone.trim()
  });

  if (req.user.role !== "ADMIN" && !req.user.companyId) {
    await User.findByIdAndUpdate(req.user._id, {
      companyId: company._id,
      companyName: company.companyName
    });
  }

  const companyJson = company.toJSON();
  res.status(201).json({
    success: true,
    message: "Company created successfully.",
    company: companyJson,
    data: companyJson
  });
};

/**
 * GET /api/companies/:id
 * Retrieve company details (restricted to owning customer or ADMIN).
 */
export const getCompanyById = async (req, res) => {
  const { id } = req.params;
  assertCompanyAccess(req.user, id);

  const company = await Company.findById(id);
  if (!company) {
    throw new AppError("Company not found.", 404);
  }

  const companyJson = company.toJSON();
  res.status(200).json({
    success: true,
    company: companyJson,
    data: companyJson
  });
};

/**
 * PUT /api/companies/:id
 * Update company details (restricted to owning customer or ADMIN).
 */
export const updateCompany = async (req, res) => {
  const { id } = req.params;
  assertCompanyAccess(req.user, id);

  const company = await Company.findById(id);
  if (!company) {
    throw new AppError("Company not found.", 404);
  }

  const { companyName, gstin, address, contactEmail, contactPhone } = req.body;

  if (typeof companyName === "string" && companyName.trim()) {
    company.companyName = companyName.trim();
  }
  if (typeof gstin === "string") {
    company.gstin = gstin.trim().toUpperCase();
  }
  if (typeof address === "string") {
    company.address = address.trim();
  }
  if (typeof contactEmail === "string") {
    company.contactEmail = contactEmail.trim().toLowerCase();
  }
  if (typeof contactPhone === "string") {
    company.contactPhone = contactPhone.trim();
  }

  await company.save();

  // Keep denormalized companyName synced on linked user profiles
  if (typeof companyName === "string" && companyName.trim()) {
    await User.updateMany(
      { companyId: company._id },
      { $set: { companyName: company.companyName } }
    );
  }

  const companyJson = company.toJSON();
  res.status(200).json({
    success: true,
    message: "Company updated successfully.",
    company: companyJson,
    data: companyJson
  });
};
