const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const dotenv = require('dotenv');

dotenv.config();
if (!process.env.JWT_SECRET) process.env.JWT_SECRET = crypto.randomBytes(48).toString('base64url');

const app = require('../src/app');
const { pool } = require('../src/config/db');

const tag = crypto.randomUUID().slice(0, 10);
const password = 'Tracking-workflow-test-42';
const accountSpecs = [
  ['Provider Tracking A', 'provider'],
  ['Provider Tracking B', 'provider'],
  ['Customer Tracking A', 'customer'],
  ['Customer Tracking B', 'customer'],
].map(([label, role]) => ({ label, role, email: `phase6-${role}-${crypto.randomUUID()}@example.invalid` }));

async function main() {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const createdEmails = [];
  const createdUserIds = [];
  let passed = 0;

  async function request(path, { method = 'GET', body, token } = {}) {
    const headers = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (token) headers.authorization = `Bearer ${token}`;
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, data: await response.json() };
  }

  function check(label, condition) {
    assert.ok(condition, label);
    passed += 1;
    console.log(`PASS ${label}`);
  }

  async function register(spec) {
    const response = await request('/api/auth/register', {
      method: 'POST', body: { name: `${spec.label} ${tag}`, email: spec.email, password, role: spec.role },
    });
    if (response.status === 201) {
      createdEmails.push(spec.email);
      createdUserIds.push(response.data.user.id);
    }
    assert.equal(response.status, 201, `register ${spec.role} test account`);
    const login = await request('/api/auth/login', { method: 'POST', body: { email: spec.email, password } });
    assert.equal(login.status, 200, `login ${spec.role} test account`);
    return { id: response.data.user.id, token: login.data.token };
  }

  async function prepareProvider(token, name, categoryIds) {
    const profile = await request('/api/provider/profile', {
      method: 'POST', token,
      body: {
        business_name: name,
        description: `Request tracking provider ${tag}`,
        service_areas: ['Hyderabad'],
        indicative_price: 500,
        is_available: true,
      },
    });
    assert.equal(profile.status, 200, 'complete provider profile');
    const categories = await request('/api/provider/categories', {
      method: 'PUT', token, body: { category_ids: categoryIds },
    });
    assert.equal(categories.status, 200, 'assign provider category');
  }

  try {
    const [providerA, providerB, customerA, customerB] = await Promise.all(accountSpecs.map(register));
    const categories = await request('/api/provider/categories', { token: providerA.token });
    assert.equal(categories.status, 200, 'load categories for test providers');
    const categoryId = categories.data.categories[0].id;
    const nextDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    await prepareProvider(providerA.token, `Phase6 A ${tag}`, [categoryId]);
    await prepareProvider(providerB.token, `Phase6 B ${tag}`, [categoryId]);

    async function createRequest(token, assignedProvider) {
      const result = await request('/api/requests', {
        method: 'POST', token,
        body: {
          provider_id: assignedProvider.id,
          category_id: categoryId,
          description: 'Please complete the requested home service.',
          service_address: '10 Test Street, Hyderabad',
          requested_date: nextDate,
          preferred_time: '11:00',
          additional_notes: 'Tracking workflow test.',
        },
      });
      if (result.status === 201) return result.data.request;
      assert.equal(result.status, 201, `create service request: ${JSON.stringify(result.data)}`);
    }

    const workflowRequest = await createRequest(customerA.token, providerA);
    const rejectRequest = await createRequest(customerA.token, providerA);
    const rejectedRequest = await createRequest(customerA.token, providerA);
    const skippedRequest = await createRequest(customerA.token, providerA);
    const otherProviderRequest = await createRequest(customerA.token, providerB);

    const incoming = await request('/api/provider/requests', { token: providerA.token });
    check('provider lists only their incoming requests', incoming.status === 200
      && incoming.data.requests.length === 4
      && incoming.data.requests.every((item) => item.provider_id === providerA.id));

    const filtered = await request(
      `/api/provider/requests?status=pending&category_id=${categoryId}&requested_date=${nextDate}&page=1&limit=10`,
      { token: providerA.token },
    );
    check('provider request filters and pagination work', filtered.status === 200
      && filtered.data.requests.length === 4 && filtered.data.pagination.total === 4);

    const assignedDetail = await request(`/api/provider/requests/${workflowRequest.id}`, { token: providerA.token });
    check('provider views assigned request and safe customer contact', assignedDetail.status === 200
      && assignedDetail.data.request.customer.name.includes('Customer Tracking A')
      && assignedDetail.data.request.customer.email === accountSpecs[2].email);

    const foreignDetail = await request(`/api/provider/requests/${otherProviderRequest.id}`, { token: providerA.token });
    check('provider cannot view another provider request', foreignDetail.status === 404);

    const accepted = await request(`/api/provider/requests/${workflowRequest.id}/accept`, { method: 'PATCH', token: providerA.token });
    check('provider accepts a pending request', accepted.status === 200 && accepted.data.request.status === 'accepted');

    const inProgress = await request(`/api/provider/requests/${workflowRequest.id}/status`, {
      method: 'PATCH', token: providerA.token, body: { status: 'in_progress' },
    });
    const completed = await request(`/api/provider/requests/${workflowRequest.id}/status`, {
      method: 'PATCH', token: providerA.token, body: { status: 'completed' },
    });
    check('provider updates accepted request through in_progress to completed', inProgress.status === 200
      && inProgress.data.request.status === 'in_progress' && completed.status === 200
      && completed.data.request.status === 'completed');

    const acceptCompleted = await request(`/api/provider/requests/${workflowRequest.id}/accept`, { method: 'PATCH', token: providerA.token });
    check('provider cannot accept an already completed request', acceptCompleted.status === 409);

    const rejected = await request(`/api/provider/requests/${rejectRequest.id}/reject`, {
      method: 'PATCH', token: providerA.token, body: { reason: 'Outside the current service schedule.' },
    });
    check('provider rejects pending request with reason', rejected.status === 200
      && rejected.data.request.status === 'rejected'
      && rejected.data.request.status_history.at(-1).reason === 'Outside the current service schedule.');

    const rejectForConflict = await request(`/api/provider/requests/${rejectedRequest.id}/reject`, {
      method: 'PATCH', token: providerA.token,
    });
    assert.equal(rejectForConflict.status, 200, 'reject request before testing rejected transition');
    const historyBeforeFailedAccept = await pool.query('SELECT COUNT(*)::integer AS count FROM status_history WHERE request_id = $1', [rejectedRequest.id]);
    const acceptRejected = await request(`/api/provider/requests/${rejectedRequest.id}/accept`, { method: 'PATCH', token: providerA.token });
    const historyAfterFailedAccept = await pool.query('SELECT COUNT(*)::integer AS count FROM status_history WHERE request_id = $1', [rejectedRequest.id]);
    check('provider cannot accept rejected request and failed change adds no history', acceptRejected.status === 409
      && historyBeforeFailedAccept.rows[0].count === historyAfterFailedAccept.rows[0].count);

    const historyBeforeSkip = await pool.query('SELECT COUNT(*)::integer AS count FROM status_history WHERE request_id = $1', [skippedRequest.id]);
    const skipped = await request(`/api/provider/requests/${skippedRequest.id}/status`, {
      method: 'PATCH', token: providerA.token, body: { status: 'completed' },
    });
    const historyAfterSkip = await pool.query('SELECT COUNT(*)::integer AS count FROM status_history WHERE request_id = $1', [skippedRequest.id]);
    check('provider cannot skip pending directly to completed', skipped.status === 409
      && historyBeforeSkip.rows[0].count === historyAfterSkip.rows[0].count);

    const history = await pool.query(
      'SELECT old_status, new_status, changed_by, changed_at FROM status_history WHERE request_id = $1 ORDER BY changed_at, id',
      [workflowRequest.id],
    );
    check('each successful provider transition is recorded by the provider', history.rows.length === 4
      && history.rows[1].new_status === 'accepted'
      && history.rows[2].new_status === 'in_progress'
      && history.rows[3].new_status === 'completed'
      && history.rows.slice(1).every((entry) => entry.changed_by === providerA.id && entry.changed_at));

    const customerView = await request(`/api/requests/${workflowRequest.id}`, { token: customerA.token });
    check('customer sees updated status and status history', customerView.status === 200
      && customerView.data.request.status === 'completed'
      && customerView.data.request.status_history.length === 4
      && customerView.data.request.status_history.at(-1).changed_at);

    const otherCustomerView = await request(`/api/requests/${workflowRequest.id}`, { token: customerB.token });
    check('customer cannot see another customer request history', otherCustomerView.status === 404);

    const providerDashboard = await request('/api/provider/dashboard', { token: providerA.token });
    const actualCounts = await pool.query(
      `SELECT COUNT(*)::integer AS total,
              COUNT(*) FILTER (WHERE status = 'pending')::integer AS pending,
              COUNT(*) FILTER (WHERE status = 'accepted')::integer AS accepted,
              COUNT(*) FILTER (WHERE status = 'in_progress')::integer AS in_progress,
              COUNT(*) FILTER (WHERE status = 'completed')::integer AS completed,
              COUNT(*) FILTER (WHERE status = 'rejected')::integer AS rejected
       FROM service_requests WHERE provider_id = $1`,
      [providerA.id],
    );
    check('provider dashboard reports real counts for assigned provider', providerDashboard.status === 200
      && providerDashboard.data.total_incoming_requests === actualCounts.rows[0].total
      && providerDashboard.data.pending_requests === actualCounts.rows[0].pending
      && providerDashboard.data.accepted_requests === actualCounts.rows[0].accepted
      && providerDashboard.data.in_progress_requests === actualCounts.rows[0].in_progress
      && providerDashboard.data.completed_requests === actualCounts.rows[0].completed
      && providerDashboard.data.rejected_requests === actualCounts.rows[0].rejected);

    const customerDenied = await request('/api/provider/requests', { token: customerA.token });
    check('customer cannot access provider request endpoints', customerDenied.status === 403);

    const noToken = await request(`/api/provider/requests/${skippedRequest.id}/accept`, { method: 'PATCH' });
    check('unauthenticated user cannot update request status', noToken.status === 401);

    console.log(`\n${passed} request tracking checks passed.`);
  } finally {
    if (createdUserIds.length) {
      await pool.query(
        'DELETE FROM service_requests WHERE customer_id = ANY($1::uuid[]) OR provider_id = ANY($1::uuid[])',
        [createdUserIds],
      );
    }
    if (createdEmails.length) {
      await pool.query('DELETE FROM users WHERE email = ANY($1::text[])', [createdEmails]);
      console.log('Removed temporary test accounts and requests.');
    }
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
  }
}

main().catch((error) => {
  console.error(`Request tracking verification failed: ${error.message}`);
  process.exitCode = 1;
});
