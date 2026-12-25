const { pool } = require('../config/db');

const PROFILE_SELECT = `
  SELECT p.id, p.user_id, p.business_name, p.description, p.service_areas,
         p.indicative_price, p.is_available, p.created_at, p.updated_at,
         COALESCE((
           SELECT jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'description', c.description) ORDER BY c.name)
           FROM provider_categories pc
           JOIN categories c ON c.id = pc.category_id
           WHERE pc.provider_id = p.user_id
         ), '[]'::jsonb) AS categories
  FROM provider_profiles p
`;

function profileFromRow(row) {
  return {
    id: row.id,
    provider_id: row.user_id,
    business_name: row.business_name,
    description: row.description,
    service_areas: row.service_areas,
    indicative_price: row.indicative_price === null ? null : Number(row.indicative_price),
    is_available: row.is_available,
    categories: row.categories,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function missingProfileError() {
  const error = new Error('Provider profile not found');
  error.status = 404;
  error.publicMessage = error.message;
  return error;
}

async function createOrCompleteProfile(providerId, profile) {
  const result = await pool.query(
    `INSERT INTO provider_profiles
       (user_id, business_name, description, service_areas, indicative_price, is_available)
     VALUES ($1, $2, $3, $4::text[], $5, $6)
     ON CONFLICT (user_id) DO UPDATE SET
       business_name = EXCLUDED.business_name,
       description = EXCLUDED.description,
       service_areas = EXCLUDED.service_areas,
       indicative_price = EXCLUDED.indicative_price,
       is_available = EXCLUDED.is_available,
       updated_at = NOW()
     RETURNING id`,
    [providerId, profile.business_name, profile.description, profile.service_areas, profile.indicative_price, profile.is_available],
  );
  return getProfile(providerId);
}

async function getProfile(providerId) {
  const result = await pool.query(`${PROFILE_SELECT} WHERE p.user_id = $1`, [providerId]);
  return result.rows[0] ? profileFromRow(result.rows[0]) : null;
}

async function updateProfile(providerId, fields) {
  const columns = {
    business_name: 'business_name',
    description: 'description',
    service_areas: 'service_areas',
    indicative_price: 'indicative_price',
    is_available: 'is_available',
  };
  const entries = Object.entries(fields);
  const assignments = entries.map(([key], index) =>
    `${columns[key]} = $${index + 2}${key === 'service_areas' ? '::text[]' : ''}`,
  );
  assignments.push('updated_at = NOW()');
  const result = await pool.query(
    `UPDATE provider_profiles SET ${assignments.join(', ')} WHERE user_id = $1 RETURNING id`,
    [providerId, ...entries.map(([, value]) => value)],
  );
  if (!result.rowCount) throw missingProfileError();
  return getProfile(providerId);
}

async function listCategories(providerId) {
  const result = await pool.query(
    `SELECT c.id, c.name, c.description, (pc.provider_id IS NOT NULL) AS selected
     FROM categories c
     LEFT JOIN provider_categories pc
       ON pc.category_id = c.id AND pc.provider_id = $1
     ORDER BY c.name`,
    [providerId],
  );
  return result.rows;
}

async function getSelectedCategories(providerId) {
  const result = await pool.query(
    `SELECT c.id, c.name, c.description
     FROM provider_categories pc JOIN categories c ON c.id = pc.category_id
     WHERE pc.provider_id = $1 ORDER BY c.name`,
    [providerId],
  );
  return result.rows;
}

async function replaceCategories(providerId, categoryIds) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const profile = await client.query('SELECT id FROM provider_profiles WHERE user_id = $1 FOR UPDATE', [providerId]);
    if (!profile.rowCount) throw missingProfileError();

    if (categoryIds.length) {
      const found = await client.query('SELECT id FROM categories WHERE id = ANY($1::uuid[])', [categoryIds]);
      if (found.rowCount !== categoryIds.length) {
        const error = new Error('One or more category IDs are invalid');
        error.status = 422;
        error.publicMessage = error.message;
        throw error;
      }
    }

    await client.query('DELETE FROM provider_categories WHERE provider_id = $1', [providerId]);
    if (categoryIds.length) {
      await client.query(
        `INSERT INTO provider_categories (provider_id, category_id)
         SELECT $1, category_id FROM unnest($2::uuid[]) AS category_id`,
        [providerId, categoryIds],
      );
    }
    await client.query('COMMIT');
    return getSelectedCategories(providerId);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function updateAvailability(providerId, isAvailable) {
  const result = await pool.query(
    `UPDATE provider_profiles SET is_available = $2, updated_at = NOW()
     WHERE user_id = $1 RETURNING id`,
    [providerId, isAvailable],
  );
  if (!result.rowCount) throw missingProfileError();
  return getProfile(providerId);
}

async function getDashboard(providerId) {
  const result = await pool.query(
    `${PROFILE_SELECT}
     WHERE p.user_id = $1`,
    [providerId],
  );
  if (!result.rows[0]) throw missingProfileError();
  const counts = await pool.query(
    `SELECT COUNT(*)::integer AS total_incoming_requests,
            COUNT(*) FILTER (WHERE status = 'pending')::integer AS pending_requests,
            COUNT(*) FILTER (WHERE status = 'accepted')::integer AS accepted_requests,
            COUNT(*) FILTER (WHERE status = 'in_progress')::integer AS in_progress_requests,
            COUNT(*) FILTER (WHERE status = 'completed')::integer AS completed_requests,
            COUNT(*) FILTER (WHERE status = 'rejected')::integer AS rejected_requests
     FROM service_requests WHERE provider_id = $1`,
    [providerId],
  );
  return {
    profile: profileFromRow(result.rows[0]),
    total_incoming_requests: counts.rows[0].total_incoming_requests,
    pending_requests: counts.rows[0].pending_requests,
    accepted_requests: counts.rows[0].accepted_requests,
    in_progress_requests: counts.rows[0].in_progress_requests,
    completed_requests: counts.rows[0].completed_requests,
    rejected_requests: counts.rows[0].rejected_requests,
  };
}

module.exports = {
  createOrCompleteProfile,
  getDashboard,
  getProfile,
  getSelectedCategories,
  listCategories,
  replaceCategories,
  updateAvailability,
  updateProfile,
};
