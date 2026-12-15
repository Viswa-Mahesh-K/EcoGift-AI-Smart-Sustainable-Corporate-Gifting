const DISPLAY_TIMEZONE = "Asia/Kolkata";

export const formatOrderDate = (value) => {
  if (!value) return "N/A";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "N/A";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: DISPLAY_TIMEZONE
  });
};

export const formatOrderTime = (value) => {
  if (!value) return "N/A";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "N/A";
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: DISPLAY_TIMEZONE
  });
};

export const formatDeliveryDate = (value) => {
  if (!value) return "Not specified";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Not specified";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: DISPLAY_TIMEZONE
  });
};

export const getTodayDateInputMin = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const validateDeliveryDateValue = (val) => {
  const trimmed = String(val || "").trim();
  if (!trimmed) {
    return "Please select when you need this order to be delivered.";
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return "Please select a valid delivery date.";
  }
  const minStr = getTodayDateInputMin();
  if (trimmed < minStr) {
    return "Delivery date cannot be in the past.";
  }
  return "";
};
