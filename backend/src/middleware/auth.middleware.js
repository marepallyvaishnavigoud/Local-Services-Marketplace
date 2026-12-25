const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../services/auth.service');

function authenticate(req, res, next) {
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+([^\s]+)$/i);
  if (!match) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(match[1], getJwtSecret(), { algorithms: ['HS256'] });
    if (typeof payload.sub !== 'string' || !['customer', 'provider'].includes(payload.role)) {
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch (error) {
    if (error.status === 500) return next(error);
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
}

module.exports = { authenticate };
