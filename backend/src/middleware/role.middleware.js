function requireRole(role) {
  if (!['customer', 'provider'].includes(role)) {
    throw new TypeError('requireRole expects customer or provider');
  }

  return function roleAuthorization(req, res, next) {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    if (req.user.role !== role) {
      return res.status(403).json({ success: false, message: 'You do not have access to this resource' });
    }
    return next();
  };
}

module.exports = { requireRole };
