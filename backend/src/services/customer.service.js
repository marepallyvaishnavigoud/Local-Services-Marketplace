const { pool } = require('../config/db');

const PROVIDER_CARD_SELECT = `
  SELECT p.user_id AS provider_id, p.business_name, p.description, p.service_areas,
         p.indicative_price, p.is_available,
         COALESCE((SELECT ROUND(AVG(r.rating)::numeric, 2) FROM reviews r WHERE r.provider_id = p.user_id), 0)::numeric AS average_rating,
         (SELECT COUNT(*)::integer FROM reviews r WHERE r.provider_id = p.user_id) AS total_reviews,
         COALESCE((
           SELECT jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'description', c.description) ORDER BY c.name)
           FROM provider_categories pc
           JOIN categories c ON c.id = pc.category_id
           WHERE pc.provider_id = p.user_id
         ), '[]'::jsonb) AS categories
  FROM provider_profiles p
`;

function providerFromRow(row) {
  return {
    provider_id: row.provider_id,
    business_name: row.business_name,
    description: row.description,
    categories: row.categories,
    service_areas: row.service_areas,
    indicative_price: row.indicative_price === null ? null : Number(row.indicative_price),
    is_available: row.is_available,
    average_rating: Number(row.average_rating || 0),
    total_reviews: row.total_reviews || 0,
  };
}

function publicError(message, status) {
  const error = new Error(message);
  error.status = status;
  error.publicMessage = message;
  return error;
}

function completeProfileCondition(alias = 'p') {
  return `length(trim(${alias}.description)) > 0
    AND cardinality(${alias}.service_areas) > 0
    AND EXISTS (SELECT 1 FROM provider_categories complete_pc WHERE complete_pc.provider_id = ${alias}.user_id)`;
}

async function listCategories() {
  const result = await pool.query('SELECT id, name, description FROM categories ORDER BY name');
  return result.rows;
}

async function searchProviders(filters) {
  const values = [];
  const conditions = [completeProfileCondition('p')];
  function add(value, sqlForParam) {
    values.push(value);
    conditions.push(sqlForParam(`$${values.length}`));
  }

  if (filters.search !== undefined) add(`%${filters.search}%`, (param) => `p.business_name ILIKE ${param}`);
  if (filters.category_id !== undefined) {
    add(filters.category_id, (param) => `EXISTS (
      SELECT 1 FROM provider_categories search_pc
      WHERE search_pc.provider_id = p.user_id AND search_pc.category_id = ${param}::uuid
    )`);
  }
  if (filters.location !== undefined) {
    add(filters.location.toLocaleLowerCase(), (param) => `EXISTS (
      SELECT 1 FROM unnest(p.service_areas) AS area(area_name)
      WHERE lower(area.area_name) = ${param}
    )`);
  }
  if (filters.min_price !== undefined) add(filters.min_price, (param) => `p.indicative_price >= ${param}`);
  if (filters.max_price !== undefined) add(filters.max_price, (param) => `p.indicative_price <= ${param}`);
  if (filters.availability === 'available') conditions.push('p.is_available = TRUE');
  if (filters.availability === 'unavailable') conditions.push('p.is_available = FALSE');

  const where = conditions.join(' AND ');
  const count = await pool.query(`SELECT COUNT(*)::integer AS total FROM provider_profiles p WHERE ${where}`, values);
  const pageValues = [...values, filters.limit, (filters.page - 1) * filters.limit];
  const limitParam = `$${pageValues.length - 1}`;
  const offsetParam = `$${pageValues.length}`;
  const result = await pool.query(
    `${PROVIDER_CARD_SELECT}
     WHERE ${where}
     ORDER BY lower(p.business_name), p.user_id
     LIMIT ${limitParam} OFFSET ${offsetParam}`,
    pageValues,
  );
  return {
    providers: result.rows.map(providerFromRow),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total: count.rows[0].total,
      total_pages: Math.ceil(count.rows[0].total / filters.limit),
    },
  };
}

async function getProvider(providerId, availability) {
  const values = [providerId];
  const conditions = ['p.user_id = $1', completeProfileCondition('p')];
  if (availability === 'available') conditions.push('p.is_available = TRUE');
  if (availability === 'unavailable') conditions.push('p.is_available = FALSE');
  const result = await pool.query(
    `${PROVIDER_CARD_SELECT}
     WHERE ${conditions.join(' AND ')}`,
    values,
  );
  return result.rows[0] ? providerFromRow(result.rows[0]) : null;
}

function requestFromRow(row) {
  return {
    id: row.id,
    provider_id: row.provider_id,
    category_id: row.category_id,
    description: row.description,
    service_address: row.service_address,
    requested_date: row.requested_date,
    preferred_time: row.preferred_time,
    additional_notes: row.additional_notes,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    status_history: row.status_history,
    provider: row.provider,
    category: row.category,
  };
}

const REQUEST_SELECT = `
  SELECT sr.id, sr.customer_id, sr.provider_id, sr.category_id, sr.description,
         sr.service_address, sr.requested_date, sr.preferred_time, sr.additional_notes,
         sr.status, sr.created_at, sr.updated_at,
         COALESCE((
           SELECT jsonb_agg(jsonb_build_object(
             'old_status', sh.old_status,
             'new_status', sh.new_status,
             'reason', sh.reason,
             'changed_at', sh.changed_at
           ) ORDER BY sh.changed_at, sh.id)
           FROM status_history sh WHERE sh.request_id = sr.id
         ), '[]'::jsonb) AS status_history,
         jsonb_build_object(
           'id', pp.user_id, 'business_name', pp.business_name,
           'description', pp.description, 'service_areas', pp.service_areas,
           'indicative_price', pp.indicative_price, 'is_available', pp.is_available
         ) AS provider,
         jsonb_build_object('id', c.id, 'name', c.name, 'description', c.description) AS category
  FROM service_requests sr
  JOIN provider_profiles pp ON pp.user_id = sr.provider_id
  JOIN categories c ON c.id = sr.category_id
`;

async function createRequest(customerId, input) {
  const requestedDate = input.requested_date;
  const today = new Date().toISOString().slice(0, 10);
  if (requestedDate < today) throw publicError('requested_date cannot be in the past', 400);

  const client = await pool.connect();
  let requestId;
  try {
    await client.query('BEGIN');
    const providerResult = await client.query(
      `SELECT p.user_id, p.is_available, p.description, p.service_areas,
              (pc.category_id IS NOT NULL) AS offers_category
       FROM provider_profiles p
       LEFT JOIN provider_categories pc
         ON pc.provider_id = p.user_id AND pc.category_id = $2::uuid
       WHERE p.user_id = $1::uuid
       FOR SHARE OF p`,
      [input.provider_id, input.category_id],
    );
    const provider = providerResult.rows[0];
    if (!provider) throw publicError('Provider not found', 404);
    if (!provider.is_available) throw publicError('Provider is not currently available', 409);
    if (!provider.description.trim() || provider.service_areas.length === 0) {
      throw publicError('Provider profile is incomplete', 409);
    }
    if (!provider.offers_category) throw publicError('Provider does not offer this category', 422);
    const address = input.service_address.toLocaleLowerCase();
    const matchesServiceArea = provider.service_areas.some((area) => address.includes(area.toLocaleLowerCase()));
    if (!matchesServiceArea) throw publicError('Service address is outside the provider service areas', 422);

    const inserted = await client.query(
      `INSERT INTO service_requests
         (customer_id, provider_id, category_id, description, service_address,
          requested_date, preferred_time, additional_notes, status)
       VALUES ($1, $2, $3, $4, $5, $6::date, $7::time, $8, 'pending')
       RETURNING id`,
      [customerId, input.provider_id, input.category_id, input.description, input.service_address,
        requestedDate, input.preferred_time || null, input.additional_notes],
    );
    requestId = inserted.rows[0].id;
    await client.query(
      `INSERT INTO status_history (request_id, old_status, new_status, changed_by)
       VALUES ($1, NULL, 'pending', $2)`,
      [requestId, customerId],
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
  return getRequest(customerId, requestId);
}

async function listMyRequests(customerId, { page, limit }) {
  const count = await pool.query('SELECT COUNT(*)::integer AS total FROM service_requests WHERE customer_id = $1', [customerId]);
  const result = await pool.query(
    `${REQUEST_SELECT}
     WHERE sr.customer_id = $1
     ORDER BY sr.created_at DESC, sr.id
     LIMIT $2 OFFSET $3`,
    [customerId, limit, (page - 1) * limit],
  );
  return {
    requests: result.rows.map(requestFromRow),
    pagination: { page, limit, total: count.rows[0].total, total_pages: Math.ceil(count.rows[0].total / limit) },
  };
}

async function getRequest(customerId, requestId) {
  const result = await pool.query(
    `${REQUEST_SELECT} WHERE sr.customer_id = $1 AND sr.id = $2::uuid`,
    [customerId, requestId],
  );
  return result.rows[0] ? requestFromRow(result.rows[0]) : null;
}

async function cancelRequest(customerId, requestId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const current = await client.query(
      'SELECT status FROM service_requests WHERE id = $1::uuid AND customer_id = $2 FOR UPDATE',
      [requestId, customerId],
    );
    if (!current.rowCount) throw publicError('Service request not found', 404);
    if (current.rows[0].status !== 'pending') throw publicError('Only pending requests can be cancelled', 409);

    await client.query(
      `UPDATE service_requests SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1::uuid AND customer_id = $2`,
      [requestId, customerId],
    );
    await client.query(
      `INSERT INTO status_history (request_id, old_status, new_status, changed_by)
       VALUES ($1::uuid, 'pending', 'cancelled', $2)`,
      [requestId, customerId],
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
  return getRequest(customerId, requestId);
}

module.exports = {
  cancelRequest,
  createRequest,
  getProvider,
  getRequest,
  listCategories,
  listMyRequests,
  searchProviders,
};
