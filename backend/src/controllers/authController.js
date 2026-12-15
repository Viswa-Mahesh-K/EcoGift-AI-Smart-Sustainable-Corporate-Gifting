import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AppError } from "../middleware/errorMiddleware.js";
import { Company, User } from "../models/index.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeRole = (role) => {
  const upper = String(role || "").toUpperCase();
  return upper === "CUSTOMER" ? "BUYER" : upper;
};

const signAuthToken = (user) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new AppError("JWT_SECRET is not configured on the server.", 500);
  }

  return jwt.sign(
    {
      id: String(user._id),
      role: normalizeRole(user.role),
      email: user.email
    },
    jwtSecret,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
};

const findOrCreateCompanyByName = async (companyName) => {
  const trimmed = (companyName || "").trim();
  if (!trimmed) {
    return null;
  }

  let company = await Company.findOne({
    companyName: new RegExp(`^${escapeRegex(trimmed)}$`, "i")
  });

  if (!company) {
    company = await Company.create({ companyName: trimmed });
  }

  return company;
};

/**
 * POST /api/auth/register
 * Public registration for BUYER accounts (never allows ADMIN or SELLER elevation).
 */
export const register = async (req, res) => {
  const {
    name,
    email,
    password,
    confirmPassword,
    companyName = "",
    companyAddress = "",
    phone = ""
  } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new AppError("Password and confirm password do not match.", 400);
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const company = await findOrCreateCompanyByName(companyName);
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role: "BUYER",
    companyId: company ? company._id : null,
    companyName: company ? company.companyName : companyName.trim(),
    companyAddress: String(companyAddress || "").trim(),
    phone: phone.trim(),
    sellerStatus: "NOT_APPLICABLE",
    isActive: true
  });

  const userJson = user.toJSON();
  const token = signAuthToken(user);

  res.status(201).json({
    success: true,
    message: "Buyer account registered successfully.",
    token,
    user: userJson,
    data: {
      token,
      user: userJson
    }
  });
};

/**
 * POST /api/auth/register/seller
 * Public registration for SELLER accounts (admin approval governs product publishing).
 */
export const registerSeller = async (req, res) => {
  const {
    name,
    businessName,
    businessAddress = "",
    productCategory = "",
    email,
    password,
    confirmPassword,
    phone = "",
    gstin = "",
    payoutDetails = {}
  } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new AppError("Password and confirm password do not match.", 400);
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const storeName = (businessName || "").trim() || `${name.trim()} Store`;

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role: "SELLER",
    businessName: storeName,
    businessAddress: String(businessAddress || "").trim(),
    productCategory: String(productCategory || "").trim(),
    companyName: storeName,
    gstin: gstin.trim().toUpperCase(),
    phone: phone.trim(),
    sellerStatus: "PENDING",
    isActive: true,
    payoutDetails: {
      accountHolderName: (payoutDetails.accountHolderName || name).trim(),
      upiId: (payoutDetails.upiId || "").trim(),
      bankName: (payoutDetails.bankName || "").trim(),
      bankAccountLast4: (payoutDetails.bankAccountLast4 || "").trim().slice(-4),
      ifscCode: (payoutDetails.ifscCode || "").trim().toUpperCase()
    }
  });

  const userJson = user.toJSON();
  const token = signAuthToken(user);

  res.status(201).json({
    success: true,
    message: "Seller account registered successfully.",
    token,
    user: userJson,
    data: {
      token,
      user: userJson
    }
  });
};

/**
 * Shared credential verification for BUYER, SELLER, and ADMIN login.
 */
const authenticateCredentials = async (email, password) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select("+password");

  if (!user) {
    throw new AppError("Invalid email or password.", 401);
  }

  if (user.isActive === false) {
    throw new AppError("This account has been deactivated. Contact administrator.", 403);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AppError("Invalid email or password.", 401);
  }

  return user;
};

/**
 * POST /api/auth/login
 * Common login endpoint authenticating ADMIN, SELLER, or BUYER and returning role + JWT.
 */
export const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await authenticateCredentials(email, password);

  const userJson = user.toJSON();
  const token = signAuthToken(user);

  res.status(200).json({
    success: true,
    message: "Login successful.",
    token,
    user: userJson,
    data: {
      token,
      user: userJson
    }
  });
};

/**
 * POST /api/auth/admin/login
 * Authenticate strictly an ADMIN user.
 */
export const adminLogin = async (req, res) => {
  const { email, password } = req.body;
  const user = await authenticateCredentials(email, password);

  if (normalizeRole(user.role) !== "ADMIN") {
    throw new AppError("Access denied. Administrator credentials required.", 403);
  }

  const userJson = user.toJSON();
  const token = signAuthToken(user);

  res.status(200).json({
    success: true,
    message: "Admin login successful.",
    token,
    user: userJson,
    data: {
      token,
      user: userJson
    }
  });
};

/**
 * POST /api/auth/admin/setup
 * Protected administrator setup endpoint:
 * - Never allows unrestricted public admin creation once an administrator exists.
 * - Requires ADMIN_SETUP_KEY when configured, or rejects if an admin is already initialized.
 */
export const setupAdminAccount = async (req, res) => {
  const { name, email, password, confirmPassword, setupKey = "" } = req.body;
  const normalizedEmail = String(email || "").trim().toLowerCase();

  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new AppError("Password and confirm password do not match.", 400);
  }

  const configuredSetupKey = (process.env.ADMIN_SETUP_KEY || "").trim();
  const existingAdminCount = await User.countDocuments({ role: "ADMIN" });

  if (existingAdminCount > 0) {
    if (!configuredSetupKey || setupKey.trim() !== configuredSetupKey) {
      throw new AppError(
        "Administrator setup is restricted. An administrator account is already configured.",
        403
      );
    }
  } else if (configuredSetupKey && setupKey.trim() !== configuredSetupKey) {
    throw new AppError("Invalid administrator setup key.", 403);
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const adminUser = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role: "ADMIN",
    companyName: "Corporate Impressions Platform",
    sellerStatus: "NOT_APPLICABLE",
    isActive: true
  });

  const userJson = adminUser.toJSON();
  res.status(201).json({
    success: true,
    message: "Administrator account initialized successfully. Please sign in.",
    user: userJson,
    data: { user: userJson }
  });
};

/**
 * GET /api/auth/me | GET /api/auth/profile
 * Return the authenticated user's profile.
 */
export const getProfile = async (req, res) => {
  const user = await User.findById(req.user._id).populate("companyId");
  if (!user) {
    throw new AppError("User profile not found.", 404);
  }

  const userJson = user.toJSON();
  if (user.companyId && typeof user.companyId === "object") {
    userJson.company = user.companyId.toJSON ? user.companyId.toJSON() : user.companyId;
    userJson.companyId = String(user.companyId._id);
    if (!userJson.companyName && userJson.company.companyName) {
      userJson.companyName = userJson.company.companyName;
    }
  }

  res.status(200).json({
    success: true,
    user: userJson,
    data: userJson
  });
};

/**
 * PUT /api/auth/me | PUT /api/auth/profile
 * Update the authenticated user's own profile details.
 */
export const updateProfile = async (req, res) => {
  const {
    name,
    phone,
    companyName,
    companyAddress,
    businessName,
    businessAddress,
    productCategory,
    gstin,
    payoutDetails
  } = req.body;
  const user = await User.findById(req.user._id);

  if (!user) {
    throw new AppError("User not found.", 404);
  }

  if (typeof name === "string" && name.trim()) {
    user.name = name.trim();
  }

  if (typeof phone === "string") {
    user.phone = phone.trim();
  }

  if (typeof companyAddress === "string") {
    user.companyAddress = companyAddress.trim();
  }

  if (typeof businessAddress === "string") {
    user.businessAddress = businessAddress.trim();
  }

  if (typeof productCategory === "string") {
    user.productCategory = productCategory.trim();
  }

  if (typeof gstin === "string") {
    user.gstin = gstin.trim().toUpperCase();
  }

  if (typeof businessName === "string" && businessName.trim()) {
    user.businessName = businessName.trim();
    user.companyName = businessName.trim();
  } else if (typeof companyName === "string" && companyName.trim()) {
    const company = await findOrCreateCompanyByName(companyName);
    user.companyId = company._id;
    user.companyName = company.companyName;
  }

  if (payoutDetails && typeof payoutDetails === "object") {
    user.payoutDetails = {
      accountHolderName: String(payoutDetails.accountHolderName || user.payoutDetails?.accountHolderName || "").trim(),
      upiId: String(payoutDetails.upiId || user.payoutDetails?.upiId || "").trim(),
      bankName: String(payoutDetails.bankName || user.payoutDetails?.bankName || "").trim(),
      bankAccountLast4: String(payoutDetails.bankAccountLast4 || user.payoutDetails?.bankAccountLast4 || "").trim().slice(-4),
      ifscCode: String(payoutDetails.ifscCode || user.payoutDetails?.ifscCode || "").trim().toUpperCase()
    };
  }

  await user.save();
  const userJson = user.toJSON();

  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    user: userJson,
    data: userJson
  });
};
