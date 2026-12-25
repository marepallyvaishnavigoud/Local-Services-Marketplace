const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const dotenv = require('dotenv');

dotenv.config();
if (!process.env.JWT_SECRET) process.env.JWT_SECRET = crypto.randomBytes(48).toString('base64url');

const app = require('../src/app');
const { pool } = require('../src/config/db');

const tag = crypto.randomUUID().slice(0, 10);
const password = 'Review-validation-test-42';
const specs = [
  { name: 'Review Provider A', role: 'provider' },
  { name: 'Review Provider B', role: 'provider' },
  { name: 'Review Customer A', role: 'customer' },
  { name: 'Review Customer B', role: 'customer' },
].map((spec) => ({ ...spec, email: `review-${spec.role}-${crypto.randomUUID()}@example.invalid` }));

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
      method: 'POST', body: { name: `${spec.name} ${tag}`, email: spec.email, password, role: spec.role },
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

  try {
    const [providerA, providerB, customerA, customerB] = await Promise.all(specs.map(register));
    const categories = await request('/api/provider/categories', { token: providerA.token });
    assert.equal(categories.status, 200, 'load seeded review-test category');
    const categoryId = categories.data.categories[0].id;
    const requestedDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const profile = await request('/api/provider/profile', {
      method: 'POST', token: providerA.token,
      body: {
        business_name: `Review Provider ${tag}`,
        description: 'Professional local service work.',
        service_areas: ['Hyderabad'],
        indicative_price: 500,
        is_available: true,
      },
    });
    assert.equal(profile.status, 200, 'prepare provider profile');
    const assigned = await request('/api/provider/categories', {
      method: 'PUT', token: providerA.token, body: { category_ids: [categoryId] },
    });
    assert.equal(assigned.status, 200, 'assign review-test category');

    async function createRequest(customer, provider) {
      const response = await request('/api/requests', {
        method: 'POST', token: customer.token,
        body: {
          provider_id: provider.id,
          category_id: categoryId,
          description: 'Please complete this service for a review test.',
          service_address: '11 Review Road, Hyderabad',
          requested_date: requestedDate,
        },
      });
      assert.equal(response.status, 201, `create review-test request: ${JSON.stringify(response.data)}`);
      return response.data.request;
    }

    async function finishRequest(customer, provider) {
      const serviceRequest = await createRequest(customer, provider);
      const accepted = await request(`/api/provider/requests/${serviceRequest.id}/accept`, { method: 'PATCH', token: provider.token });
      assert.equal(accepted.status, 200, 'accept review-test request');
      const started = await request(`/api/provider/requests/${serviceRequest.id}/status`, {
        method: 'PATCH', token: provider.token, body: { status: 'in_progress' },
      });
      assert.equal(started.status, 200, 'start review-test request');
      const completed = await request(`/api/provider/requests/${serviceRequest.id}/status`, {
        method: 'PATCH', token: provider.token, body: { status: 'completed' },
      });
      assert.equal(completed.status, 200, 'complete review-test request');
      return serviceRequest;
    }

    const completedRequests = [];
    for (let index = 0; index < 5; index += 1) completedRequests.push(await finishRequest(customerA, providerA));
    const pendingRequest = await createRequest(customerA, providerA);
    const acceptedRequest = await createRequest(customerA, providerA);
    await request(`/api/provider/requests/${acceptedRequest.id}/accept`, { method: 'PATCH', token: providerA.token });
    const inProgressRequest = await createRequest(customerA, providerA);
    await request(`/api/provider/requests/${inProgressRequest.id}/accept`, { method: 'PATCH', token: providerA.token });
    await request(`/api/provider/requests/${inProgressRequest.id}/status`, {
      method: 'PATCH', token: providerA.token, body: { status: 'in_progress' },
    });
    const rejectedRequest = await createRequest(customerA, providerA);
    await request(`/api/provider/requests/${rejectedRequest.id}/reject`, { method: 'PATCH', token: providerA.token });
    const otherCustomerCompleted = await finishRequest(customerB, providerA);

    let firstReview;
    for (let index = 0; index < completedRequests.length; index += 1) {
      const response = await request('/api/reviews', {
        method: 'POST', token: customerA.token,
        body: {
          requestId: completedRequests[index].id,
          rating: index + 1,
          comment: index === 4 ? 'Excellent service, delivered on time.' : '',
        },
      });
      if (index === 4) firstReview = response;
      assert.equal(response.status, 201, `submit ${index + 1}-star review`);
    }
    check('customer reviews a completed request', firstReview.status === 201
      && firstReview.data.review.rating === 5
      && firstReview.data.review.customer.display_name.includes('Review Customer A')
      && !('email' in firstReview.data.review.customer));

    const pendingReview = await request('/api/reviews', {
      method: 'POST', token: customerA.token, body: { requestId: pendingRequest.id, rating: 5 },
    });
    check('pending request cannot be reviewed', pendingReview.status === 409);
    const acceptedReview = await request('/api/reviews', {
      method: 'POST', token: customerA.token, body: { requestId: acceptedRequest.id, rating: 5 },
    });
    check('accepted request cannot be reviewed', acceptedReview.status === 409);
    const inProgressReview = await request('/api/reviews', {
      method: 'POST', token: customerA.token, body: { requestId: inProgressRequest.id, rating: 5 },
    });
    check('in-progress request cannot be reviewed', inProgressReview.status === 409);
    const rejectedReview = await request('/api/reviews', {
      method: 'POST', token: customerA.token, body: { requestId: rejectedRequest.id, rating: 5 },
    });
    check('rejected request cannot be reviewed', rejectedReview.status === 409);

    const otherOwnerReview = await request('/api/reviews', {
      method: 'POST', token: customerA.token, body: { requestId: otherCustomerCompleted.id, rating: 5 },
    });
    check('customer cannot review another customer request', otherOwnerReview.status === 404);
    const duplicateReview = await request('/api/reviews', {
      method: 'POST', token: customerA.token, body: { requestId: completedRequests[4].id, rating: 4 },
    });
    check('customer cannot review the same request twice', duplicateReview.status === 409);

    const lowRating = await request('/api/reviews', {
      method: 'POST', token: customerA.token, body: { requestId: completedRequests[0].id, rating: 0 },
    });
    const highRating = await request('/api/reviews', {
      method: 'POST', token: customerA.token, body: { requestId: completedRequests[0].id, rating: 6 },
    });
    const fractionalRating = await request('/api/reviews', {
      method: 'POST', token: customerA.token, body: { requestId: completedRequests[0].id, rating: 3.5 },
    });
    check('ratings below one are rejected', lowRating.status === 400);
    check('ratings above five are rejected', highRating.status === 400);
    check('non-integer ratings are rejected', fractionalRating.status === 400);
    const longComment = await request('/api/reviews', {
      method: 'POST', token: customerA.token,
      body: { requestId: completedRequests[0].id, rating: 4, comment: 'x'.repeat(2001) },
    });
    check('review comment limit is enforced', longComment.status === 400);

    const customerReviews = await request(`/api/reviews/provider/${providerA.id}?page=1&limit=2`, { token: customerA.token });
    check('customer views paginated provider reviews', customerReviews.status === 200
      && customerReviews.data.reviews.length === 2 && customerReviews.data.pagination.total === 5
      && customerReviews.data.reviews[0].category.name);
    const providerReviews = await request(`/api/reviews/provider/${providerA.id}`, { token: providerA.token });
    check('provider views reviews for own profile', providerReviews.status === 200 && providerReviews.data.pagination.total === 5);
    const otherProviderReviews = await request(`/api/reviews/provider/${providerA.id}`, { token: providerB.token });
    check('provider cannot view another provider review data', otherProviderReviews.status === 403);
    const providerSubmit = await request('/api/reviews', {
      method: 'POST', token: providerA.token,
      body: { requestId: completedRequests[0].id, rating: 5 },
    });
    check('provider cannot submit customer reviews', providerSubmit.status === 403);

    const summary = await request(`/api/reviews/provider/${providerA.id}/summary`, { token: customerA.token });
    check('average rating is calculated from PostgreSQL reviews', summary.status === 200
      && summary.data.summary.average_rating === 3 && summary.data.summary.total_reviews === 5);
    check('rating distribution is calculated correctly', JSON.stringify(summary.data.summary.rating_distribution)
      === JSON.stringify({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }));

    const unauthenticated = await request('/api/reviews', {
      method: 'POST', body: { requestId: completedRequests[0].id, rating: 5 },
    });
    check('unauthenticated users cannot submit reviews', unauthenticated.status === 401);

    console.log(`\n${passed} review checks passed.`);
  } finally {
    if (createdUserIds.length) {
      await pool.query(
        'DELETE FROM service_requests WHERE customer_id = ANY($1::uuid[]) OR provider_id = ANY($1::uuid[])',
        [createdUserIds],
      );
    }
    if (createdEmails.length) {
      await pool.query('DELETE FROM users WHERE email = ANY($1::text[])', [createdEmails]);
      console.log('Removed temporary review test users and requests.');
    }
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
  }
}

main().catch((error) => {
  console.error(`Review verification failed: ${error.message}`);
  process.exitCode = 1;
});
