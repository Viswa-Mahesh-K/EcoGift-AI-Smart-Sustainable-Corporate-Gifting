import nodemailer from "nodemailer";

let cachedTransporter = null;

/**
 * Check whether email credentials are configured in environment variables.
 */
export const isEmailConfigured = () => {
  return Boolean(
    (process.env.EMAIL_USER || "").trim() &&
      (process.env.EMAIL_PASSWORD || "").trim()
  );
};

const getTransporter = () => {
  if (cachedTransporter) return cachedTransporter;

  const user = (process.env.EMAIL_USER || "").trim();
  const pass = (process.env.EMAIL_PASSWORD || "").trim();

  if (process.env.EMAIL_HOST) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT) || 587,
      secure: Number(process.env.EMAIL_PORT) === 465,
      auth: { user, pass }
    });
  } else {
    cachedTransporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass }
    });
  }

  return cachedTransporter;
};

/**
 * Send an email via Nodemailer when credentials are configured.
 * Fails gracefully with a warning log so mail outages never break core transactions.
 */
export const sendEmail = async ({ to, subject, text, html, attachments = [] }) => {
  if (!to) {
    return { sent: false, skipped: true, reason: "Missing recipient email" };
  }

  if (!isEmailConfigured()) {
    console.info(
      `[EMAIL] Skipped "${subject}" to ${to} (EMAIL_USER / EMAIL_PASSWORD not configured).`
    );
    return { sent: false, skipped: true, reason: "Email credentials not configured" };
  }

  try {
    const transporter = getTransporter();
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to,
      subject,
      text,
      html,
      attachments
    });

    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.warn(`[EMAIL] Failed to send "${subject}" to ${to}: ${error.message}`);
    return { sent: false, error: error.message };
  }
};

export const sendQuotationCreatedEmail = async ({ user, quotation, pdfBuffer = null }) => {
  if (!user?.email) return { sent: false, skipped: true };

  const attachments = pdfBuffer
    ? [
        {
          filename: `quotation-${quotation.quotationNumber}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf"
        }
      ]
    : [];

  return sendEmail({
    to: user.email,
    subject: `Your Corporate Gifting Quotation ${quotation.quotationNumber}`,
    text: `Hello ${user.name},\n\nYour quotation ${quotation.quotationNumber} (Total: INR ${quotation.grandTotal}) is ready for review and approval.\nValid until: ${new Date(quotation.validUntil).toISOString().split("T")[0]}.\n\nThank you,\nEcoGifts Team`,
    attachments
  });
};

export const sendQuotationApprovedEmail = async ({ user, quotation }) => {
  if (!user?.email) return { sent: false, skipped: true };

  return sendEmail({
    to: user.email,
    subject: `Quotation ${quotation.quotationNumber} Approved`,
    text: `Hello ${user.name},\n\nYour quotation ${quotation.quotationNumber} (INR ${quotation.grandTotal}) has been approved. You may now place your bulk order.\n\nThank you,\nEcoGifts Team`
  });
};

export const sendOrderPlacedEmail = async ({ user, order }) => {
  if (!user?.email) return { sent: false, skipped: true };

  return sendEmail({
    to: user.email,
    subject: `Bulk Order Confirmed: ${order.orderNumber}`,
    text: `Hello ${user.name},\n\nYour bulk order ${order.orderNumber} (Total: INR ${order.totalAmount}) has been received and inventory has been reserved.\nCurrent status: ${order.status}\n\nThank you,\nEcoGifts Team`
  });
};

export const sendOrderStatusUpdatedEmail = async ({ user, order }) => {
  if (!user?.email) return { sent: false, skipped: true };

  return sendEmail({
    to: user.email,
    subject: `Order ${order.orderNumber} Status Update: ${order.status}`,
    text: `Hello ${user.name},\n\nYour bulk order ${order.orderNumber} status has been updated to: ${order.status}.\n\nThank you,\nEcoGifts Team`
  });
};
