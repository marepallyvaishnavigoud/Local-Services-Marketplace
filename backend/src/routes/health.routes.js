const express = require('express');
const { pool } = require('../config/db');

const router = express.Router();

router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Local Services Marketplace API is running',
  });
});

router.get('/db', async (req, res, next) => {
  if (!process.env.DATABASE_URL) {
    return res.status(503).json({
      success: false,
      message: 'Database is not configured. Set DATABASE_URL in backend/.env.',
    });
  }

  try {
    const result = await pool.query('SELECT NOW() AS database_time');
    return res.json({
      success: true,
      message: 'PostgreSQL connection is healthy',
      databaseTime: result.rows[0].database_time,
    });
  } catch (error) {
    error.status = 503;
    error.publicMessage = 'Unable to connect to PostgreSQL';
    return next(error);
  }
});

module.exports = router;
