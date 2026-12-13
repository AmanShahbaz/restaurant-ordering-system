// Integration tests: real HTTP requests -> Express -> services -> MongoDB
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { findDish, loginAs, startTestServer } from '../helpers.js';

let server, http, admin, kitchen, customer;

beforeAll(async () => {
  server = await startTestServer();
  http = server.http;
  admin = await loginAs(http, 'admin');
  kitchen = await loginAs(http, 'kitchen');
  customer = await loginAs(http, 'customer');
});
afterAll(() => server?.stop());

async function placeOrder(dishName = 'Garlic Naan', extra = {}) {
  const dish = await findDish(http, dishName);
  return http
    .post('/api/orders')
    .set(customer.auth)
    .send({ items: [{ menuItemId: dish.id, qty: 2 }], orderType: 'pickup', phone: '03001234567', ...extra });
}

describe('authentication', () => {
  it('registers a customer, even if the request asks for the admin role', async () => {
    const res = await http
      .post('/api/auth/register')
      .send({ name: 'New User', email: 'New@demo.com', password: 'secret1', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: 'new@demo.com', role: 'customer' });
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('refuses a duplicate email', async () => {
    const res = await http.post('/api/auth/register').send({ name: 'Copy', email: 'ADMIN@demo.com', password: 'secret1' });
    expect(res.status).toBe(409);
  });

  it('refuses a wrong password and a NoSQL injection attempt', async () => {
    const wrong = await http.post('/api/auth/login').send({ email: 'admin@demo.com', password: 'wrong' });
    expect(wrong.status).toBe(401);
    const injection = await http.post('/api/auth/login').send({ email: 'admin@demo.com', password: { $ne: '' } });
    expect(injection.status).toBe(400);
  });

  it('refuses a missing or forged token', async () => {
    expect((await http.get('/api/orders')).status).toBe(401);
    expect((await http.get('/api/orders').set('Authorization', 'Bearer forged')).status).toBe(401);
  });
});

describe('role permissions', () => {
  it('lets only staff and admins see all orders', async () => {
    expect((await http.get('/api/orders').set(customer.auth)).status).toBe(403);
    expect((await http.get('/api/orders').set(kitchen.auth)).status).toBe(200);
  });

  it('lets only admins change the menu or see users', async () => {
    expect((await http.post('/api/categories').set(kitchen.auth).send({ name: 'Soups' })).status).toBe(403);
    expect((await http.get('/api/users').set(kitchen.auth)).status).toBe(403);
  });
});

describe('category and menu CRUD', () => {
  it('creates, reads, updates and deletes a category and a dish', async () => {
    const category = (await http.post('/api/categories').set(admin.auth).send({ name: 'Soups' })).body;
    const created = await http
      .post('/api/menu')
      .set(admin.auth)
      .send({ name: 'Hot & Sour', price: 400, categoryId: category.id });
    expect(created.status).toBe(201);
    const dishUrl = `/api/menu/${created.body.id}`;

    // A partial update keeps the other fields
    const updated = await http.put(dishUrl).set(admin.auth).send({ available: false });
    expect(updated.body).toMatchObject({ name: 'Hot & Sour', price: 400, available: false, categoryId: category.id });

    // A category that still has dishes cannot be deleted
    const categoryUrl = `/api/categories/${category.id}`;
    expect((await http.delete(categoryUrl).set(admin.auth)).status).toBe(409);
    expect((await http.delete(dishUrl).set(admin.auth)).status).toBe(204);
    expect((await http.put(categoryUrl).set(admin.auth).send({ name: 'Broths' })).body.name).toBe('Broths');
    expect((await http.delete(categoryUrl).set(admin.auth)).status).toBe(204);
    expect((await http.get('/api/categories')).body.map((c) => c.name)).not.toContain('Broths');
  });

  it('refuses duplicate category names, ignoring case', async () => {
    expect((await http.post('/api/categories').set(admin.auth).send({ name: 'mains' })).status).toBe(409);
  });

  it('answers bad ids and bad JSON with 400, and unknown ids with 404', async () => {
    expect((await http.put('/api/menu/not-an-id').set(admin.auth).send({ price: 5 })).status).toBe(400);
    expect((await http.delete('/api/menu/000000000000000000000000').set(admin.auth)).status).toBe(404);
    const badJson = await http.post('/api/auth/login').set('Content-Type', 'application/json').send('{oops');
    expect(badJson.status).toBe(400);
  });
});

describe('orders', () => {
  it('uses the price from the database, not from the browser', async () => {
    const dish = await findDish(http, 'Beef Biryani');
    const res = await placeOrder('Beef Biryani', {
      items: [{ menuItemId: dish.id, qty: 2, price: 1 }],
      orderType: 'delivery',
      address: '12 Mall Road',
      total: 1,
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ subtotal: 1900, deliveryFee: 150, total: 2050, status: 'placed' });
  });

  it('refuses a dish that is sold out', async () => {
    const res = await placeOrder('Kheer');
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('Kheer is no longer available');
  });

  it('gives simultaneous orders different numbers', async () => {
    const results = await Promise.all(Array.from({ length: 8 }, () => placeOrder()));
    expect(new Set(results.map((r) => r.body.number)).size).toBe(8);
  });

  it('follows the status flow and blocks skipping or late cancelling', async () => {
    const { id } = (await placeOrder()).body;
    const setStatus = (status) => http.patch(`/api/orders/${id}/status`).set(kitchen.auth).send({ status });

    expect((await setStatus('ready')).status).toBe(409);
    expect((await setStatus('preparing')).body.status).toBe('preparing');
    expect((await http.patch(`/api/orders/${id}/cancel`).set(customer.auth)).status).toBe(409);
    expect((await setStatus('ready')).status).toBe(200);
    expect((await setStatus('completed')).status).toBe(200);
    expect((await setStatus(undefined)).status).toBe(409);
  });

  it('lets either the cancel or the kitchen win, never both', async () => {
    const { id } = (await placeOrder()).body;
    const results = await Promise.all([
      http.patch(`/api/orders/${id}/cancel`).set(customer.auth),
      http.patch(`/api/orders/${id}/status`).set(kitchen.auth).send({ status: 'preparing' }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  });

  it('keeps customers away from each other\'s orders', async () => {
    const { id } = (await placeOrder()).body;
    const other = (await http.post('/api/auth/register').send({ name: 'Other', email: 'other@demo.com', password: 'secret1' })).body;
    const auth = { Authorization: `Bearer ${other.token}` };
    expect((await http.patch(`/api/orders/${id}/cancel`).set(auth)).status).toBe(403);
    expect((await http.get('/api/orders/mine').set(auth)).body).toEqual([]);
  });
});

describe('user management', () => {
  it('creates staff, changes their role and deletes them', async () => {
    const details = { name: 'Bilal', email: 'bilal@demo.com', password: 'secret1', role: 'staff' };
    const created = await http.post('/api/users').set(admin.auth).send(details);
    expect(created.body.role).toBe('staff');
    const auth = { Authorization: `Bearer ${(await http.post('/api/auth/login').send(details)).body.token}` };
    expect((await http.get('/api/orders').set(auth)).status).toBe(200);

    // A role change applies at once, even to a token that was issued earlier
    const url = `/api/users/${created.body.id}`;
    expect((await http.put(url).set(admin.auth).send({ role: 'customer' })).body.role).toBe('customer');
    expect((await http.get('/api/orders').set(auth)).status).toBe(403);

    expect((await http.delete(url).set(admin.auth)).status).toBe(204);
    expect((await http.get('/api/orders/mine').set(auth)).status).toBe(401);
  });

  it('stops admins from demoting or deleting themselves', async () => {
    const url = `/api/users/${admin.user.id}`;
    expect((await http.put(url).set(admin.auth).send({ role: 'customer' })).status).toBe(403);
    expect((await http.delete(url).set(admin.auth)).status).toBe(403);
  });
});
