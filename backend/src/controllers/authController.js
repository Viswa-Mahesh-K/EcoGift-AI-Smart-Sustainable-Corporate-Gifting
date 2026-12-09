import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AppError } from "../middleware/errorMiddleware.js";
import { Company, User } from "../models/index.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const signAuthToken = (user) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new AppError("JWT_SECRET is not configured on the server.", 500);
  }

  return jwt.sign(
    {
      id: String(user._id),
      role: user.role,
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
 * Register a new corporate customer account (always assigned CUSTOMER role).
 */
export const register = async (req, res) => {
  const { name, email, password, companyName = "", phone = "" } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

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
    role: "CUSTOMER",
    companyId: company ? company._id : null,
    companyName: company ? company.companyName : companyName.trim(),
    phone: phone.trim()
  });

  const userJson = user.toJSON();
  const token = signAuthToken(user);

  res.status(201).json({
    success: true,
    message: "Account registered successfully.",
    token,
    user: userJson,
    data: {
      token,
      user: userJson
    }
  });
};

/**
 * Shared credential verification for customer and admin login.
 */
const authenticateCredentials = async (email, password) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select("+password");

  if (!user) {
    throw new AppError("Invalid email or password.", 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AppError("Invalid email or password.", 401);
  }

  return user;
};

/**
 * POST /api/auth/login
 * Authenticate a customer or admin and return a JWT token.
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

  if (user.role !== "ADMIN") {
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
 * GET /api/auth/me | GET /api/auth/profile
 * Return the authenticated user's profile (including linked company details if present).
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
  const { name, phone, companyName } = req.body;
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

  if (typeof companyName === "string" && companyName.trim()) {
    const company = await findOrCreateCompanyByName(companyName);
    user.companyId = company._id;
    user.companyName = company.companyName;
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
