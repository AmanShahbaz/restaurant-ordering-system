// Real implementation: calls the Node.js/Express REST API (see README).
import { API_URL } from '../config.js';
import { announceSessionExpired, getToken } from './session.js';

// Split into small steps to keep each function simple (the code metrics
// report flagged the original single function as too complex).

// body is sent as JSON; file (a photo) is sent as it is
function buildOptions(method, body, file, token) {
  const headers = { 'Content-Type': file ? file.type : 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const payload = file || (body === undefined ? undefined : JSON.stringify(body));
  return { method, headers, body: payload };
}

async function send(url, options) {
  try {
    return await fetch(url, options);
  } catch {
    throw new Error('Cannot reach the server. Please try again.');
  }
}

async function readJson(res) {
  if (res.status === 204) return null;
  return res.json().catch(() => null);
}

async function request(path, { method = 'GET', body, file } = {}) {
  const token = getToken();
  const res = await send(`${API_URL}${path}`, buildOptions(method, body, file, token));
  const data = await readJson(res);
  if (res.status === 401 && token) announceSessionExpired();
  if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);
  return data;
}

export const httpApi = {
  login: (credentials) => request('/api/auth/login', { method: 'POST', body: credentials }),
  register: (details) => request('/api/auth/register', { method: 'POST', body: details }),

  getCategories: () => request('/api/categories'),
  createCategory: (data) => request('/api/categories', { method: 'POST', body: data }),
  updateCategory: (id, data) => request(`/api/categories/${id}`, { method: 'PUT', body: data }),
  deleteCategory: (id) => request(`/api/categories/${id}`, { method: 'DELETE' }),

  getMenu: () => request('/api/menu'),
  createMenuItem: (data) => request('/api/menu', { method: 'POST', body: data }),
  updateMenuItem: (id, data) => request(`/api/menu/${id}`, { method: 'PUT', body: data }),
  deleteMenuItem: (id) => request(`/api/menu/${id}`, { method: 'DELETE' }),

  getMyOrders: () => request('/api/orders/mine'),
  getAllOrders: () => request('/api/orders'),
  getSalesStats: () => request('/api/stats/sales'),
  createOrder: (data) => request('/api/orders', { method: 'POST', body: data }),
  updateOrderStatus: (id, status) => request(`/api/orders/${id}/status`, { method: 'PATCH', body: { status } }),
  cancelOrder: (id) => request(`/api/orders/${id}/cancel`, { method: 'PATCH' }),

  getUsers: () => request('/api/users'),
  createUser: (data) => request('/api/users', { method: 'POST', body: data }),
  updateUser: (id, data) => request(`/api/users/${id}`, { method: 'PUT', body: data }),
  deleteUser: (id) => request(`/api/users/${id}`, { method: 'DELETE' }),

  uploadImage: (file) => request('/api/images', { method: 'POST', file }),

  createFeedback: (data) => request('/api/feedback', { method: 'POST', body: data }),
  getFeedback: () => request('/api/feedback'),
  deleteFeedback: (id) => request(`/api/feedback/${id}`, { method: 'DELETE' }),
};
