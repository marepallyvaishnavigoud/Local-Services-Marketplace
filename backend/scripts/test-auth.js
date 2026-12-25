const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const express = require('express');
const dotenv = require('dotenv');

dotenv.config();
// Keep this fallback in this test process only; it never writes to .env.
if (!process.env.JWT_SECRET) process.env.JWT_SECRET = crypto.randomBytes(48).toString('base64url');

const app = require('../src/app');
const { pool } = require('../src/config/db');
const { authenticate } = require('../src/middleware/auth.middleware');
const { requireRole } = require('../src/middleware/role.middleware');

const customerEmail = `phase3-customer-${crypto.randomUUID()}@example.invalid`;
const providerEmail = `phase3-provider-${crypto.randomUUID()}@example.invalid`;
const password = 'Marketplace-test-pass-42';
const testApp = express();
const roleRoutes = express.Router();

roleRoutes.get('/customer', authenticate, requireRole('customer'), (req, res) => res.json({ success: true }));
roleRoutes.get('/provider', authenticate, requireRole('provider'), (req, res) => res.json({ success: true }));
testApp.use('/api/auth/__test/role', roleRoutes);
testApp.use(app);

async function main() {
  const server = testApp.listen(0, '127.0.0.1');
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

  try {
    const customer = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Phase 3 Test Customer', email: customerEmail.toUpperCase(), password, role: 'customer' },
    });
    if (customer.status === 201) createdEmails.push(customerEmail);
    check('customer registration and email normalization', customer.status === 201 && customer.data.user.email === customerEmail && !('password_hash' in customer.data.user));

    const provider = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Phase 3 Test Provider', email: providerEmail, password, role: 'provider' },
    });
    if (provider.status === 201) createdEmails.push(providerEmail);
    check('provider registration', provider.status === 201 && provider.data.user.role === 'provider');

    const duplicate = await request('/api/auth/register', {
      method: 'POST', body: { name: 'Duplicate', email: customerEmail, password, role: 'customer' },
    });
    check('duplicate email rejected', duplicate.status === 409);

    const invalidEmail = await request('/api/auth/register', {
      method: 'POST', body: { name: 'Bad Email', email: 'not-an-email', password, role: 'customer' },
    });
    check('invalid email rejected', invalidEmail.status === 400);

    const invalidRole = await request('/api/auth/register', {
      method: 'POST', body: { name: 'Bad Role', email: `invalid-role-${crypto.randomUUID()}@example.invalid`, password, role: 'admin' },
    });
    check('invalid role rejected', invalidRole.status === 400);

    const customerLogin = await request('/api/auth/login', {
      method: 'POST', body: { email: customerEmail, password },
    });
    check('customer login returns JWT and safe user', customerLogin.status === 200 && typeof customerLogin.data.token === 'string' && !('password_hash' in customerLogin.data.user));

    const badLogin = await request('/api/auth/login', {
      method: 'POST', body: { email: customerEmail, password: 'wrong-password' },
    });
    check('incorrect password rejected generically', badLogin.status === 401 && badLogin.data.message === 'Invalid email or password');

    const missingToken = await request('/api/auth/me');
    check('protected route rejects missing token', missingToken.status === 401);

    const invalidToken = await request('/api/auth/me', { token: 'not-a-valid-jwt' });
    check('protected route rejects invalid token', invalidToken.status === 401);

    const customerRoleDenied = await request('/api/auth/__test/role/provider', { token: customerLogin.data.token });
    check('customer cannot access provider route', customerRoleDenied.status === 403);

    const providerLogin = await request('/api/auth/login', {
      method: 'POST', body: { email: providerEmail, password },
    });
    const providerRoleDenied = await request('/api/auth/__test/role/customer', { token: providerLogin.data.token });
    check('provider cannot access customer route', providerLogin.status === 200 && providerRoleDenied.status === 403);

    const currentUser = await request('/api/auth/me', { token: customerLogin.data.token });
    check('current user endpoint returns logged-in account', currentUser.status === 200 && currentUser.data.user.id === customer.data.user.id && !('password_hash' in currentUser.data.user));

    const logout = await request('/api/auth/logout', { method: 'POST', token: customerLogin.data.token });
    check('logout documents client-side token discard', logout.status === 200 && /discard/i.test(logout.data.message));
    console.log(`\n${passed} authentication checks passed.`);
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
  console.error(`Authentication verification failed: ${error.message}`);
  process.exitCode = 1;
});
