export const adminOrManager = (req, res, next) => {
  const allowedRoles = ["admin", "manager"];

  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "Access denied! Only Admin or Manager can perform this action.",
    });
  }

  next();
};