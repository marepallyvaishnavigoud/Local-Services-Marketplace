const { pool } = require('../config/db');

const REQUEST_SELECT = `
  SELECT sr.id, sr.customer_id, sr.provider_id, sr.category_id, sr.description,
         sr.service_address, sr.requested_date, sr.preferred_time, sr.additional_notes,
         sr.status, sr.created_at, sr.updated_at,
         jsonb_build_object('id', u.id, 'name', u.name, 'email', u.email) AS customer,
         jsonb_build_object('id', c.id, 'name', c.name, 'description', c.description) AS category,
         COALESCE((
           SELECT jsonb_agg(jsonb_build_object(
             'old_status', sh.old_status,
             'new_status', sh.new_status,
             'reason', sh.reason,
             'changed_at', sh.changed_at
           ) ORDER BY sh.changed_at, sh.id)
           FROM status_history sh WHERE sh.request_id = sr.id
         ), '[]'::jsonb) AS status_history
  FROM service_requests sr
  JOIN users u ON u.id = sr.customer_id
  JOIN categories c ON c.id = sr.category_id
`;

function publicError(message, status) {
  const error = new Error(message);
  error.status = status;
  error.publicMessage = message;
  return error;
}

function requestFromRow(row) {
  return {
    id: row.id,
    provider_id: row.provider_id,
    category_id: row.category_id,
    customer: row.customer,
    category: row.category,
    description: row.description,
    service_address: row.service_address,
    requested_date: row.requested_date,
    preferred_time: row.preferred_time,
    additional_notes: row.additional_notes,
    status: row.status,
    status_history: row.status_history,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function listRequests(providerId, filters) {
  const values = [providerId];
  const conditions = ['sr.provider_id = $1'];
  if (filters.status) {
    values.push(filters.status);
    conditions.push(`sr.status = $${values.length}`);
  }
  if (filters.category_id) {
    values.push(filters.category_id);
    conditions.push(`sr.category_id = $${values.length}::uuid`);
  }
  if (filters.requested_date) {
    values.push(filters.requested_date);
    conditions.push(`sr.requested_date = $${values.length}::date`);
  }
  const where = conditions.join(' AND ');
  const count = await pool.query(`SELECT COUNT(*)::integer AS total FROM service_requests sr WHERE ${where}`, values);
  const listValues = [...values, filters.limit, (filters.page - 1) * filters.limit];
  const result = await pool.query(
    `${REQUEST_SELECT}
     WHERE ${where}
     ORDER BY sr.requested_date ASC, sr.created_at DESC
     LIMIT $${listValues.length - 1} OFFSET $${listValues.length}`,
    listValues,
  );
  return {
    requests: result.rows.map(requestFromRow),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total: count.rows[0].total,
      total_pages: Math.ceil(count.rows[0].total / filters.limit),
    },
  };
}

async function getRequest(providerId, requestId) {
  const result = await pool.query(
    `${REQUEST_SELECT} WHERE sr.provider_id = $1 AND sr.id = $2::uuid`,
    [providerId, requestId],
  );
  return result.rows[0] ? requestFromRow(result.rows[0]) : null;
}

async function transitionRequest(providerId, requestId, newStatus, reason = null) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const currentResult = await client.query(
      'SELECT status FROM service_requests WHERE id = $1::uuid AND provider_id = $2 FOR UPDATE',
      [requestId, providerId],
    );
    if (!currentResult.rowCount) throw publicError('Service request not found', 404);
    const oldStatus = currentResult.rows[0].status;
    const validTransitions = {
      pending: ['accepted', 'rejected'],
      accepted: ['in_progress'],
      in_progress: ['completed'],
      completed: [],
      rejected: [],
      cancelled: [],
    };
    if (!validTransitions[oldStatus].includes(newStatus)) {
      throw publicError(`Cannot change request status from ${oldStatus} to ${newStatus}`, 409);
    }

    const updated = await client.query(
      `UPDATE service_requests SET status = $3, updated_at = NOW()
       WHERE id = $1::uuid AND provider_id = $2 AND status = $4
       RETURNING id`,
      [requestId, providerId, newStatus, oldStatus],
    );
    if (!updated.rowCount) throw publicError('Request status changed; reload and try again', 409);
    await client.query(
      `INSERT INTO status_history (request_id, old_status, new_status, changed_by, reason)
       VALUES ($1::uuid, $2, $3, $4, $5)`,
      [requestId, oldStatus, newStatus, providerId, reason],
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
  return getRequest(providerId, requestId);
}

module.exports = { getRequest, listRequests, transitionRequest };
