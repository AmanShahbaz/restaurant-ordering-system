// Integration tests for the WebSocket server, using several real clients
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { findDish, loginAs, openSocket, startTestServer } from '../helpers.js';

let server, http, admin, kitchen, customer;

beforeAll(async () => {
  server = await startTestServer();
  http = server.http;
  admin = await loginAs(http, 'admin');
  kitchen = await loginAs(http, 'kitchen');
  customer = await loginAs(http, 'customer');
});
afterAll(() => server?.stop());

async function connect(token) {
  const client = await openSocket(server.wsUrl, token);
  await client.waitFor('connection:ready');
  return client;
}

describe('live updates', () => {
  it('sends orders to the kitchen and the owner, but not to other customers', async () => {
    const other = (await http.post('/api/auth/register').send({ name: 'Other', email: 'other@demo.com', password: 'secret1' })).body;
    const [kitchenWs, customerWs, otherWs] = await Promise.all([kitchen.token, customer.token, other.token].map(connect));
    const dish = await findDish(http, 'Garlic Naan');

    const order = (
      await http
        .post('/api/orders')
        .set(customer.auth)
        .send({ items: [{ menuItemId: dish.id, qty: 1 }], orderType: 'pickup', phone: '03001234567' })
    ).body;
    expect(await kitchenWs.waitFor('order:created')).toEqual(order);

    await http.patch(`/api/orders/${order.id}/status`).set(kitchen.auth).send({ status: 'preparing' });
    expect(await customerWs.waitFor('order:updated')).toMatchObject({ id: order.id, status: 'preparing' });

    // Menu changes go to everyone. It is the first thing the other customer
    // receives, which proves the order messages were never sent to them.
    await http.put(`/api/menu/${dish.id}`).set(admin.auth).send({ price: 130 });
    await otherWs.waitFor('menu:updated');
    expect(otherWs.messages).toEqual([]);
  });

  it('lets visitors who are not logged in receive menu changes, but no orders', async () => {
    const guestWs = await connect('');
    const dish = await findDish(http, 'Beef Biryani');
    await http
      .post('/api/orders')
      .set(customer.auth)
      .send({ items: [{ menuItemId: dish.id, qty: 1 }], orderType: 'pickup', phone: '03001234567' });
    await http.put(`/api/menu/${dish.id}`).set(admin.auth).send({ available: false });
    await guestWs.waitFor('menu:updated');
    expect(guestWs.messages).toEqual([]); // the order:created message was never sent to the guest
    await http.put(`/api/menu/${dish.id}`).set(admin.auth).send({ available: true });
  });

  it('closes connections that have a bad token', async () => {
    const client = await openSocket(server.wsUrl, 'forged');
    expect(await client.closed).toBe(4401);
  });

  it('disconnects a user whose account is deleted', async () => {
    const details = { name: 'Temp', email: 'temp@demo.com', password: 'secret1' };
    const temp = (await http.post('/api/auth/register').send(details)).body;
    const client = await connect(temp.token);
    await http.delete(`/api/users/${temp.user.id}`).set(admin.auth);
    expect(await client.closed).toBe(4401);
  });
});
