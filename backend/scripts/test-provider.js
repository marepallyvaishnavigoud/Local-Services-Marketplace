const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const express = require('express');
const dotenv = require('dotenv');

dotenv.config();
if (!process.env.JWT_SECRET) process.env.JWT_SECRET = crypto.randomBytes(48).toString('base64url');

const app = require('../src/app');
const { pool } = require('../src/config/db');

const password = 'Provider-management-test-42';
const providerEmail = `phase4-provider-${crypto.randomUUID()}@example.invalid`;
const otherProviderEmail = `phase4-other-provider-${crypto.randomUUID()}@example.invalid`;
const customerEmail = `phase4-customer-${crypto.randomUUID()}@example.invalid`;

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

  try {
    const provider = await register('Phase 4 Provider', providerEmail, 'provider');
    const otherProvider = await register('Phase 4 Other Provider', otherProviderEmail, 'provider');
    const customer = await register('Phase 4 Customer', customerEmail, 'customer');

    const profileInput = {
      business_name: 'Hyderabad Home Experts',
      description: 'Home repairs and maintenance.',
      service_areas: ['Hyderabad'],
      indicative_price: 450.5,
      is_available: true,
    };
    const createProfile = await request('/api/provider/profile', { method: 'POST', token: provider.token, body: profileInput });
    check('provider creates/completes own profile', createProfile.status === 200 && createProfile.data.profile.business_name === profileInput.business_name);

    const ownProfile = await request('/api/provider/profile', { token: provider.token });
    check('provider retrieves own profile', ownProfile.status === 200 && ownProfile.data.profile.provider_id === provider.id);

    const areas = ['Hyderabad', 'Secunderabad', 'Sangareddy'];
    const updateProfile = await request('/api/provider/profile', {
      method: 'PUT', token: provider.token,
      body: { description: 'Updated home services.', service_areas: areas, indicative_price: 725.25 },
    });
    check('provider updates profile, service areas, and price', updateProfile.status === 200
      && updateProfile.data.profile.description === 'Updated home services.'
      && JSON.stringify(updateProfile.data.profile.service_areas) === JSON.stringify(areas)
      && updateProfile.data.profile.indicative_price === 725.25);

    const availableCategories = await request('/api/provider/categories', { token: provider.token });
    assert.equal(availableCategories.status, 200, 'provider category list is available');
    const categoryIds = availableCategories.data.categories.slice(0, 2).map((category) => category.id);
    const selectedCategories = await request('/api/provider/categories', {
      method: 'PUT', token: provider.token, body: { category_ids: categoryIds },
    });
    check('provider selects multiple categories', availableCategories.status === 200 && categoryIds.length === 2
      && selectedCategories.status === 200 && selectedCategories.data.categories.length === 2);

    const availability = await request('/api/provider/availability', {
      method: 'PUT', token: provider.token, body: { is_available: false },
    });
    check('provider toggles availability', availability.status === 200 && availability.data.is_available === false);

    const noToken = await request('/api/provider/profile');
    check('unauthenticated user cannot access provider APIs', noToken.status === 401);

    const customerDenied = await request('/api/provider/profile', { token: customer.token });
    check('customer cannot access provider APIs', customerDenied.status === 403);

    const crossProviderWrite = await request('/api/provider/profile', {
      method: 'PUT', token: otherProvider.token,
      body: { provider_id: provider.id, business_name: 'Unauthorized overwrite' },
    });
    const profileAfterAttempt = await request('/api/provider/profile', { token: provider.token });
    check('provider cannot target another provider profile', crossProviderWrite.status === 400
      && profileAfterAttempt.data.profile.business_name === profileInput.business_name);

    const dashboard = await request('/api/provider/dashboard', { token: provider.token });
    const actualCounts = await pool.query(
      `SELECT COUNT(*)::integer AS total,
              COUNT(*) FILTER (WHERE status = 'pending')::integer AS pending,
              COUNT(*) FILTER (WHERE status = 'completed')::integer AS completed
       FROM service_requests WHERE provider_id = $1`,
      [provider.id],
    );
    check('dashboard returns profile and database request totals', dashboard.status === 200
      && dashboard.data.profile.is_available === false
      && dashboard.data.profile.categories.length === 2
      && dashboard.data.total_incoming_requests === actualCounts.rows[0].total
      && dashboard.data.pending_requests === actualCounts.rows[0].pending
      && dashboard.data.completed_requests === actualCounts.rows[0].completed);

    const badPrice = await request('/api/provider/profile', {
      method: 'PUT', token: provider.token, body: { indicative_price: -1 },
    });
    check('negative price rejected', badPrice.status === 400);

    console.log(`\n${passed} provider checks passed.`);
  } finally {
    if (createdEmails.length) {
      await pool.query('DELETE FROM users WHERE email = ANY($1::text[])', [createdEmails]);
      console.log('Removed temporary test accounts.');
    }
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
  }
}

main().catch((error) => {
  console.error(`Provider verification failed: ${error.message}`);
  process.exitCode = 1;
});
