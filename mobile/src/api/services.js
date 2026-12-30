import { api } from './client';
export const authApi = { login: async (data) => (await api.post('/auth/login', data)).data, register: async (data) => (await api.post('/auth/register', data)).data, me: async () => (await api.get('/auth/me')).data };
export const customerApi = { categories: async () => (await api.get('/customer/categories')).data, providers: async (params) => (await api.get('/customer/providers', { params })).data, provider: async (id) => (await api.get(`/customer/providers/${id}`)).data };
export const providerApi = {
 dashboard: async () => (await api.get('/provider/dashboard')).data,
 profile: async () => (await api.get('/provider/profile')).data,
 saveProfile: async (data, exists) => (await api[exists ? 'put' : 'post']('/provider/profile', data)).data,
 categories: async () => (await api.get('/provider/categories')).data,
 saveCategories: async (category_ids) => (await api.put('/provider/categories', { category_ids })).data,
 availability: async (is_available) => (await api.put('/provider/availability', { is_available })).data,
 requests: async (params) => (await api.get('/provider/requests', { params })).data,
 request: async (id) => (await api.get(`/provider/requests/${id}`)).data,
 accept: async (id) => (await api.patch(`/provider/requests/${id}/accept`, {})).data,
 reject: async (id, reason = '') => (await api.patch(`/provider/requests/${id}/reject`, { reason })).data,
 updateStatus: async (id, status) => (await api.patch(`/provider/requests/${id}/status`, { status })).data,
};
export const requestApi = { create: async (data) => (await api.post('/requests', data)).data, list: async (params) => (await api.get('/requests/my-requests', { params })).data, get: async (id) => (await api.get(`/requests/${id}`)).data, cancel: async (id) => (await api.delete(`/requests/${id}`)).data };
export const reviewApi = {
 list: async (providerId, params = {}) => (await api.get(`/reviews/provider/${providerId}`, { params })).data,
 summary: async (providerId) => (await api.get(`/reviews/provider/${providerId}/summary`)).data,
 submit: async (data) => (await api.post('/reviews', data)).data,
 hasReviewForRequest: async (providerId, requestId) => {
  const result = await api.get(`/reviews/provider/${providerId}`, { params: { limit: 100 } });
  const reviews = [...(result.data.reviews || [])];
  const pages = result.data.pagination?.total_pages || 1;
  if (pages > 1) {
   const remaining = await Promise.all(Array.from({ length: pages - 1 }, (_, index) =>
    api.get(`/reviews/provider/${providerId}`, { params: { limit: 100, page: index + 2 } }),
   ));
   remaining.forEach(page => reviews.push(...(page.data.reviews || [])));
  }
  return reviews.some(review => review.request_id === requestId);
 },
};
