// Integration tests for feedback, dish photos and the free delivery rule
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { findDish, loginAs, openSocket, startTestServer } from '../helpers.js';

let server, http, admin, customer;

beforeAll(async () => {
  server = await startTestServer();
  http = server.http;
  admin = await loginAs(http, 'admin');
  customer = await loginAs(http, 'customer');
});
afterAll(() => server?.stop());

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

describe('feedback', () => {
  const feedback = { name: 'Sara', email: 'sara@example.com', rating: 5, message: 'Lovely biryani!' };

  it('lets anyone send feedback and tells admins straight away', async () => {
    const adminWs = await openSocket(server.wsUrl, admin.token);
    await adminWs.waitFor('connection:ready');
    const res = await http.post('/api/feedback').send(feedback);
    expect(res.status).toBe(201);
    expect(await adminWs.waitFor('feedback:created')).toMatchObject({ name: 'Sara', rating: 5 });
  });

  it('rejects a rating outside 1 to 5 and a missing message', async () => {
    expect((await http.post('/api/feedback').send({ ...feedback, rating: 6 })).status).toBe(400);
    expect((await http.post('/api/feedback').send({ ...feedback, message: '' })).status).toBe(400);
  });

  it('lets only admins read and delete feedback', async () => {
    expect((await http.get('/api/feedback').set(customer.auth)).status).toBe(403);
    const list = (await http.get('/api/feedback').set(admin.auth)).body;
    expect(list[0].message).toBe('Lovely biryani!');
    expect((await http.delete(`/api/feedback/${list[0].id}`).set(admin.auth)).status).toBe(204);
    expect((await http.get('/api/feedback').set(admin.auth)).body).toHaveLength(0);
  });
});

describe('dish photos', () => {
  it('uploads a photo, serves it, and deletes it when the dish stops using it', async () => {
    const upload = await http.post('/api/images').set(admin.auth).set('Content-Type', 'image/png').send(PNG);
    expect(upload.status).toBe(201);
    const { url } = upload.body;

    const image = await http.get(url);
    expect(image.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(image.body, PNG)).toBe(0);

    const dish = await findDish(http, 'Garlic Naan');
    expect((await http.put(`/api/menu/${dish.id}`).set(admin.auth).send({ imageUrl: url })).body.imageUrl).toBe(url);
    await http.put(`/api/menu/${dish.id}`).set(admin.auth).send({ imageUrl: '' });
    expect((await http.get(url)).status).toBe(404);
  });

  it('refuses files that are not really images, and non-admins', async () => {
    const fake = Buffer.from('<script>alert(1)</script>');
    expect((await http.post('/api/images').set(admin.auth).set('Content-Type', 'image/png').send(fake)).status).toBe(400);
    expect((await http.post('/api/images').set(customer.auth).set('Content-Type', 'image/png').send(PNG)).status).toBe(403);
  });

  it('only accepts photo addresses from this site', async () => {
    const dish = await findDish(http, 'Garlic Naan');
    const res = await http.put(`/api/menu/${dish.id}`).set(admin.auth).send({ imageUrl: 'https://evil.example/x.jpg' });
    expect(res.status).toBe(400);
  });

  it('gives the demo dishes their photos', async () => {
    expect((await findDish(http, 'Beef Biryani')).imageUrl).toBe('/images/dishes/beef-biryani.jpg');
  });
});

describe('free delivery', () => {
  async function deliveryOrder(qty) {
    const dish = await findDish(http, 'Chicken Karahi (Half)'); // Rs 1,450
    return (
      await http
        .post('/api/orders')
        .set(customer.auth)
        .send({ items: [{ menuItemId: dish.id, qty }], orderType: 'delivery', address: '12 Mall Road', phone: '03001234567' })
    ).body;
  }

  it('charges the delivery fee below Rs 3,000 and nothing from Rs 3,000', async () => {
    expect(await deliveryOrder(2)).toMatchObject({ subtotal: 2900, deliveryFee: 150, total: 3050 });
    expect(await deliveryOrder(3)).toMatchObject({ subtotal: 4350, deliveryFee: 0, total: 4350 });
  });
});

describe('demo menu', () => {
  it('has the Burgers, Pizza and Sandwiches categories with photos', async () => {
    const names = (await http.get('/api/categories')).body.map((c) => c.name);
    expect(names).toEqual(expect.arrayContaining(['Burgers', 'Pizza', 'Sandwiches']));
    expect((await findDish(http, 'Zinger Burger')).imageUrl).toBe('/images/dishes/zinger-burger.jpg');
  });

  it('adds only the demo dishes an older database is missing', async () => {
    const { addMissingDemoMenu } = await import('../../src/seed.js');
    expect(await addMissingDemoMenu()).toEqual({ categories: 0, dishes: 0 });
    const club = await findDish(http, 'Club Sandwich');
    await http.delete(`/api/menu/${club.id}`).set(admin.auth);
    expect(await addMissingDemoMenu()).toEqual({ categories: 0, dishes: 1 });
    expect(await findDish(http, 'Club Sandwich')).toBeTruthy();
  });
});

describe('payment methods', () => {
  async function orderWith(paymentMethod) {
    const dish = await findDish(http, 'Garlic Naan');
    return http
      .post('/api/orders')
      .set(customer.auth)
      .send({ items: [{ menuItemId: dish.id, qty: 1 }], orderType: 'pickup', phone: '03001234567', paymentMethod });
  }
  const kitchenAuth = async () => (await loginAs(http, 'kitchen')).auth;

  it('marks online and card orders as paid when placed, with a demo reference', async () => {
    for (const method of ['online', 'card']) {
      const { body } = await orderWith(method);
      expect(body).toMatchObject({ paymentMethod: method, paymentStatus: 'paid' });
      expect(body.paymentRef).toMatch(/^DEMO-[0-9A-F]{8}$/);
    }
  });

  it('collects cash and card-on-delivery payments when the order is completed', async () => {
    const auth = await kitchenAuth();
    for (const method of ['cash', 'card_on_delivery']) {
      const { body } = await orderWith(method);
      expect(body).toMatchObject({ paymentMethod: method, paymentStatus: 'unpaid', paymentRef: '' });
      for (const status of ['preparing', 'ready', 'completed']) {
        await http.patch(`/api/orders/${body.id}/status`).set(auth).send({ status });
      }
      const done = (await http.get('/api/orders/mine').set(customer.auth)).body.find((o) => o.id === body.id);
      expect(done).toMatchObject({ status: 'completed', paymentStatus: 'paid' });
    }
  });

  it('refunds a paid order that is cancelled', async () => {
    const { body } = await orderWith('card');
    const cancelled = await http.patch(`/api/orders/${body.id}/cancel`).set(customer.auth);
    expect(cancelled.body).toMatchObject({ status: 'cancelled', paymentStatus: 'refunded' });
  });

  it('refuses an unknown payment method', async () => {
    expect((await orderWith('crypto')).status).toBe(400);
  });

  it('shows sales by payment method on the dashboard', async () => {
    const { body } = await http.get('/api/stats/sales').set(admin.auth);
    expect(body.paymentMethods.map((p) => p.method)).toEqual(['cash', 'card_on_delivery', 'online', 'card']);
    const card = body.paymentMethods.find((p) => p.method === 'card');
    expect(card.orders).toBeGreaterThanOrEqual(1); // the cancelled card order is not counted
  });
});
