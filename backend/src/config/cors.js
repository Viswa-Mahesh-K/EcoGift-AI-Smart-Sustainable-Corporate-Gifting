const normalizeOrigin = (value = "") => String(value).trim().replace(/\/+$/, "");

export const getAllowedOrigins = () => {
  return (
    process.env.FRONTEND_URL ||
    "http://localhost:5173,http://localhost:5174"
  )
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);
};

export const isLocalDevOrigin = (origin = "") => {
  if (process.env.NODE_ENV === "production") {
    return false;
  }

  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
};

export const isOriginAllowed = (origin) => {
  if (!origin) return true;
  const cleanOrigin = normalizeOrigin(origin);
  return getAllowedOrigins().includes(cleanOrigin) || isLocalDevOrigin(cleanOrigin);
};
