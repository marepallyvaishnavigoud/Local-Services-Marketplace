const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const dotenv = require('dotenv');

dotenv.config();
if (!process.env.JWT_SECRET) process.env.JWT_SECRET = crypto.randomBytes(48).toString('base64url');

const app = require('../src/app');
const { pool } = require('../src/config/db');

const tag = crypto.randomUUID().slice(0, 10);
const password = 'Customer-search-test-42';
const customerEmail = `phase5-customer-${tag}@example.invalid`;
const otherCustomerEmail = `phase5-other-customer-${tag}@example.invalid`;
const providerEmail = `phase5-provider-${tag}@example.invalid`;
const unavailableEmail = `phase5-unavailable-${tag}@example.invalid`;
const requestIds = [];

async function main() {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const createdEmails = [];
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

  async function register(name, email, role) {
    const response = await request('/api/auth/register', {
      method: 'POST', body: { name, email, password, role },
    });
    if (response.status === 201) createdEmails.push(email);
    assert.equal(response.status, 201, `register ${role} test account`);
    const login = await request('/api/auth/login', { method: 'POST', body: { email, password } });
    assert.equal(login.status, 200, `login ${role} test account`);
    return { id: response.data.user.id, token: login.data.token };
  }

  async function completeProvider(token, businessName, price, areas, categoryIds, available) {
    const profile = await request('/api/provider/profile', {
      method: 'POST', token, body: {
        business_name: businessName,
        description: `Phase 5 searchable provider ${tag}`,
        service_areas: areas,
        indicative_price: price,
        is_available: available,
      },
    });
    assert.equal(profile.status, 200, 'complete provider profile');
    const categories = await request('/api/provider/categories', {
      method: 'PUT', token, body: { category_ids: categoryIds },
    });
    assert.equal(categories.status, 200, 'assign provider categories');
  }

  try {
    const customer = await register(`Phase 5 Customer ${tag}`, customerEmail, 'customer');
    const otherCustomer = await register(`Phase 5 Other Customer ${tag}`, otherCustomerEmail, 'customer');
    const provider = await register(`Phase 5 Provider ${tag}`, providerEmail, 'provider');
    const unavailable = await register(`Phase 5 Unavailable ${tag}`, unavailableEmail, 'provider');

    const categoryResponse = await request('/api/customer/categories', { token: customer.token });
    check('customer retrieves service categories', categoryResponse.status === 200 && categoryResponse.data.categories.length > 0);
    const categoryIds = categoryResponse.data.categories.slice(0, 2).map((category) => category.id);
    assert.equal(categoryIds.length, 2, 'seeded categories available for provider setup');

    const businessName = `Phase5-${tag}-Available Home Services`;
    await completeProvider(provider.token, businessName, 123.45, ['Hyderabad', 'Sangareddy'], [categoryIds[0]], true);
    await completeProvider(unavailable.token, `Phase5-${tag}-Unavailable Services`, 99, ['Hyderabad'], [categoryIds[0]], false);

    const nameSearch = await request(`/api/customer/providers?search=${encodeURIComponent(`Phase5-${tag}-Available`)}`, { token: customer.token });
    check('customer searches providers by business name', nameSearch.status === 200
      && nameSearch.data.providers.some((item) => item.provider_id === provider.id));

    const filtered = await request(
      `/api/customer/providers?category_id=${categoryIds[0]}&location=Sangareddy&min_price=120&max_price=130&availability=available`,
      { token: customer.token },
    );
    check('customer filters by category, location, price, and availability', filtered.status === 200
      && filtered.data.providers.some((item) => item.provider_id === provider.id)
      && filtered.data.providers.every((item) => item.is_available));

    const unavailableFilter = await request(
      `/api/customer/providers?search=${encodeURIComponent(tag)}&availability=unavailable`,
      { token: customer.token },
    );
    check('customer can explicitly search unavailable providers', unavailableFilter.status === 200
      && unavailableFilter.data.providers.some((item) => item.provider_id === unavailable.id));

    const providerProfile = await request(`/api/customer/providers/${provider.id}`, { token: customer.token });
    check('customer views completed provider profile', providerProfile.status === 200
      && providerProfile.data.provider.business_name === businessName
      && providerProfile.data.provider.categories.length === 1);

    const requestedDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const requestBody = {
      provider_id: provider.id,
      category_id: categoryIds[0],
      description: 'Please repair a leaking kitchen tap.',
      service_address: '12 Test Road, Hyderabad',
      requested_date: requestedDate,
      preferred_time: '10:30',
      additional_notes: 'Please call on arrival.',
    };
    const created = await request('/api/requests', { method: 'POST', token: customer.token, body: requestBody });
    if (created.status === 201) requestIds.push(created.data.request.id);
    assert.equal(created.status, 201, `create request failed: ${JSON.stringify(created.data)}`);
    check('customer creates valid pending request', created.status === 201
      && created.data.request.status === 'pending'
      && created.data.request.preferred_time === '10:30:00'
      && created.data.request.provider.id === provider.id);

    const history = await pool.query(
      `SELECT new_status, changed_by FROM status_history WHERE request_id = $1`,
      [created.data.request.id],
    );
    check('request creation records initial status history', history.rows.length === 1
      && history.rows[0].new_status === 'pending' && history.rows[0].changed_by === customer.id);

    const invalidProvider = await request('/api/requests', {
      method: 'POST', token: customer.token, body: { ...requestBody, provider_id: 'bad-id' },
    });
    check('invalid provider ID rejected', invalidProvider.status === 400);

    const unknownProvider = await request('/api/requests', {
      method: 'POST', token: customer.token,
      body: { ...requestBody, provider_id: '00000000-0000-4000-8000-000000000000' },
    });
    check('unknown provider ID rejected', unknownProvider.status === 404);

    const invalidCategory = await request('/api/requests', {
      method: 'POST', token: customer.token, body: { ...requestBody, category_id: 'bad-id' },
    });
    check('invalid category ID rejected', invalidCategory.status === 400);

    const unknownCategory = await request('/api/requests', {
      method: 'POST', token: customer.token,
      body: { ...requestBody, category_id: '00000000-0000-4000-8000-000000000000' },
    });
    check('unknown category ID rejected', unknownCategory.status === 422);

    const unavailableRequest = await request('/api/requests', {
      method: 'POST', token: customer.token, body: { ...requestBody, provider_id: unavailable.id },
    });
    check('request to unavailable provider rejected', unavailableRequest.status === 409);

    const wrongArea = await request('/api/requests', {
      method: 'POST', token: customer.token, body: { ...requestBody, service_address: '12 Test Road, Austin' },
    });
    check('out-of-area request rejected', wrongArea.status === 422);

    const invalidBody = await request('/api/requests', {
      method: 'POST', token: customer.token, body: { ...requestBody, description: 'short' },
    });
    check('invalid request body rejected', invalidBody.status === 400);

    const noToken = await request('/api/requests', { method: 'POST', body: requestBody });
    check('unauthenticated user cannot create a request', noToken.status === 401);

    const providerDenied = await request('/api/requests', { method: 'POST', token: provider.token, body: requestBody });
    check('provider cannot create customer request', providerDenied.status === 403);

    const otherCustomerRequest = await request(`/api/requests/${created.data.request.id}`, { token: otherCustomer.token });
    check('customer cannot access another customer request', otherCustomerRequest.status === 404);

    const requestList = await request('/api/requests/my-requests', { token: customer.token });
    check('customer lists own requests with provider details', requestList.status === 200
      && requestList.data.requests.some((item) => item.id === created.data.request.id));

    const detail = await request(`/api/requests/${created.data.request.id}`, { token: customer.token });
    check('customer retrieves own request details', detail.status === 200 && detail.data.request.id === created.data.request.id);

    const cancelled = await request(`/api/requests/${created.data.request.id}`, { method: 'DELETE', token: customer.token });
    check('customer can cancel a pending request', cancelled.status === 200 && cancelled.data.request.status === 'cancelled');

    console.log(`\n${passed} customer and request checks passed.`);
  } finally {
    if (requestIds.length) {
      await pool.query('DELETE FROM service_requests WHERE id = ANY($1::uuid[])', [requestIds]);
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
  console.error(`Customer verification failed: ${error.message}`);
  process.exitCode = 1;
});
