const normalizeRole = (role) => {
  const upper = String(role || "").toUpperCase();
  return upper === "CUSTOMER" ? "BUYER" : upper;
};

/**
 * Restrict route access to users holding one of the permitted roles (ADMIN, SELLER, BUYER).
 */
export const authorizeRoles = (...allowedRoles) => {
  const normalizedAllowed = allowedRoles.map(normalizeRole);

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required."
      });
    }

    const userRole = normalizeRole(req.user.role);
    if (!normalizedAllowed.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You do not have permission to perform this action."
      });
    }

    next();
  };
};

export default authorizeRoles;
