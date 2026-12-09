import crypto from "node:crypto";
import Razorpay from "razorpay";

/**
 * Check whether Razorpay gateway credentials are configured in backend/.env.
 */
export const isRazorpayConfigured = () => {
  return Boolean(
    (process.env.RAZORPAY_KEY_ID || "").trim() &&
      (process.env.RAZORPAY_KEY_SECRET || "").trim()
  );
};

export const getRazorpayKeyId = () => (process.env.RAZORPAY_KEY_ID || "").trim();

export const getRazorpayClient = () => {
  if (!isRazorpayConfigured()) {
    return null;
  }

  return new Razorpay({
    key_id: (process.env.RAZORPAY_KEY_ID || "").trim(),
    key_secret: (process.env.RAZORPAY_KEY_SECRET || "").trim()
  });
};

/**
 * Verify Razorpay Checkout HMAC-SHA256 payment signature strictly on the backend.
 */
export const verifyRazorpaySignature = ({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  secretOverride = null
}) => {
  const secret = (secretOverride || process.env.RAZORPAY_KEY_SECRET || "").trim();
  if (!secret || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  const actualBuf = Buffer.from(String(razorpaySignature), "utf8");
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};
