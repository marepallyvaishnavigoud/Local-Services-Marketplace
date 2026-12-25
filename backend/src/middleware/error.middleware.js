function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.path}`,
  });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) {
    if (error.publicMessage) console.error('Database health check failed:', error.code || 'unknown');
    else console.error('Unhandled API error:', error.name || 'Error', error.code || 'unknown');
  }

  return res.status(status).json({
    success: false,
    message: error.publicMessage || (status >= 500 ? 'Internal server error' : error.message),
  });
}

module.exports = { notFoundHandler, errorHandler };
