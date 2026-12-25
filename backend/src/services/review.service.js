const { pool } = require('../config/db');

function publicError(message, status) {
  const error = new Error(message);
  error.status = status;
  error.publicMessage = message;
  return error;
}

async function submitReview(customerId, { requestId, rating, comment }) {
  const client = await pool.connect();
  let reviewId;
  try {
    await client.query('BEGIN');
    const request = await client.query(
      `SELECT id, provider_id, status
       FROM service_requests
       WHERE id = $1::uuid AND customer_id = $2
       FOR SHARE`,
      [requestId, customerId],
    );
    if (!request.rowCount) throw publicError('Service request not found', 404);
    if (request.rows[0].status !== 'completed') {
      throw publicError('Only completed service requests can be reviewed', 409);
    }

    const inserted = await client.query(
      `INSERT INTO reviews (request_id, customer_id, provider_id, rating, comment)
       VALUES ($1::uuid, $2, $3, $4, $5)
       RETURNING id`,
      [requestId, customerId, request.rows[0].provider_id, rating, comment],
    );
    reviewId = inserted.rows[0].id;
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    if (error.code === '23505') throw publicError('This service request already has a review', 409);
    throw error;
  } finally {
    client.release();
  }
  return getReviewById(reviewId);
}

async function getReviewById(reviewId) {
  const result = await pool.query(
    `SELECT r.id, r.request_id, r.provider_id, r.rating, r.comment, r.created_at,
            u.name AS customer_display_name,
            c.id AS category_id, c.name AS category_name
     FROM reviews r
     JOIN users u ON u.id = r.customer_id
     JOIN service_requests sr ON sr.id = r.request_id
     JOIN categories c ON c.id = sr.category_id
     WHERE r.id = $1::uuid`,
    [reviewId],
  );
  return result.rows[0] ? reviewFromRow(result.rows[0]) : null;
}

function reviewFromRow(row) {
  return {
    id: row.id,
    request_id: row.request_id,
    provider_id: row.provider_id,
    customer: { display_name: row.customer_display_name },
    rating: row.rating,
    comment: row.comment,
    category: { id: row.category_id, name: row.category_name },
    created_at: row.created_at,
  };
}

async function listProviderReviews(providerId, { page, limit }) {
  const provider = await pool.query('SELECT id FROM users WHERE id = $1::uuid AND role = $2', [providerId, 'provider']);
  if (!provider.rowCount) throw publicError('Provider not found', 404);
  const count = await pool.query('SELECT COUNT(*)::integer AS total FROM reviews WHERE provider_id = $1::uuid', [providerId]);
  const result = await pool.query(
    `SELECT r.id, r.request_id, r.provider_id, r.rating, r.comment, r.created_at,
            u.name AS customer_display_name,
            c.id AS category_id, c.name AS category_name
     FROM reviews r
     JOIN users u ON u.id = r.customer_id
     JOIN service_requests sr ON sr.id = r.request_id
     JOIN categories c ON c.id = sr.category_id
     WHERE r.provider_id = $1::uuid
     ORDER BY r.created_at DESC, r.id DESC
     LIMIT $2 OFFSET $3`,
    [providerId, limit, (page - 1) * limit],
  );
  return {
    reviews: result.rows.map(reviewFromRow),
    pagination: { page, limit, total: count.rows[0].total, total_pages: Math.ceil(count.rows[0].total / limit) },
  };
}

async function getProviderSummary(providerId) {
  const provider = await pool.query('SELECT id FROM users WHERE id = $1::uuid AND role = $2', [providerId, 'provider']);
  if (!provider.rowCount) throw publicError('Provider not found', 404);
  const result = await pool.query(
    `SELECT COUNT(*)::integer AS total_reviews,
            COALESCE(ROUND(AVG(rating)::numeric, 2), 0)::numeric AS average_rating,
            COUNT(*) FILTER (WHERE rating = 1)::integer AS one_star,
            COUNT(*) FILTER (WHERE rating = 2)::integer AS two_star,
            COUNT(*) FILTER (WHERE rating = 3)::integer AS three_star,
            COUNT(*) FILTER (WHERE rating = 4)::integer AS four_star,
            COUNT(*) FILTER (WHERE rating = 5)::integer AS five_star
     FROM reviews WHERE provider_id = $1::uuid`,
    [providerId],
  );
  const row = result.rows[0];
  return {
    average_rating: Number(row.average_rating),
    total_reviews: row.total_reviews,
    rating_distribution: {
      1: row.one_star,
      2: row.two_star,
      3: row.three_star,
      4: row.four_star,
      5: row.five_star,
    },
  };
}

module.exports = { getProviderSummary, listProviderReviews, submitReview };
