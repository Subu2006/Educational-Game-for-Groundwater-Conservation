// server/middleware/rbac.js
// Unit III: Role-Based Access Control (RBAC) Middleware

function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required prior to role verification.'
      });
    }

    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

    // Admin has superuser access to all roles
    if (req.user.role === 'ADMIN' || roles.includes(req.user.role)) {
      return next();
    }

    return res.status(403).json({
      success: false,
      error: `Forbidden. This action requires one of the following roles: [${roles.join(', ')}]. Your current role is '${req.user.role}'.`
    });
  };
}

module.exports = {
  requireRole
};

