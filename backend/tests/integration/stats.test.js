// Integration tests for the admin sales dashboard API (GET /api/stats/sales)
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { findDish, loginAs, startTestServer } from '../helpers.js';
import { Order } from '../../src/models/Order.js';
import { dayKey, monthKey } from '../../src/utils/salesDates.js';

const TZ = 'Asia/Karachi';
const DAY = 24 * 3600 * 1000;
let server, http, admin, kitchen, customer;

beforeAll(async () => {
  server = await startTestServer();
  http = server.http;
  admin = await loginAs(http, 'admin');
  kitchen = await loginAs(http, 'kitchen');
  customer = await loginAs(http, 'customer');
});
afterAll(() => server?.stop());

async function order(dishName, qty) {
  const dish = await findDish(http, dishName);
  const res = await http
    .post('/api/orders')
    .set(customer.auth)
    .send({ items: [{ menuItemId: dish.id, qty }], orderType: 'pickup', phone: '03001234567' });
  return res.body;
}

// An order from the past, written straight to MongoDB with a chosen date
function pastOrder(number, daysAgo, line) {
  const createdAt = new Date(Date.now() - daysAgo * DAY);
  const total = line.price * line.qty;
  return Order.collection.insertOne({
    number,
    customerId: new mongoose.Types.ObjectId(customer.user.id),
    customerName: 'Sara Customer',
    items: [{ ...line, menuItemId: new mongoose.Types.ObjectId(line.menuItemId) }],
    orderType: 'pickup',
    address: '',
    phone: '03001234567',
    notes: '',
    subtotal: total,
    deliveryFee: 0,
    total,
    status: 'completed',
    createdAt,
    updatedAt: createdAt,
  });
}

describe('sales statistics', () => {
  it('is only available to admins', async () => {
    expect((await http.get('/api/stats/sales')).status).toBe(401);
    expect((await http.get('/api/stats/sales').set(customer.auth)).status).toBe(403);
    expect((await http.get('/api/stats/sales').set(kitchen.auth)).status).toBe(403);
  });

  it('starts at zero with an empty database', async () => {
    const { body } = await http.get('/api/stats/sales').set(admin.auth);
    expect(body).toMatchObject({ totalOrders: 0, totalRevenue: 0, averageOrderValue: 0, topItems: [], recentOrders: [] });
    expect(body.daily).toHaveLength(14);
    expect(body.monthly).toHaveLength(12);
    expect(body.today).toMatchObject({ revenue: 0, orders: 0 });
  });

  it('calculates every figure from the real orders', async () => {
    const naan = await findDish(http, 'Garlic Naan'); // Rs 120
    const biryani = await findDish(http, 'Beef Biryani'); // Rs 950
    await order('Garlic Naan', 2); // 240 today
    await order('Beef Biryani', 1); // 950 today
    const cancelled = await order('Beef Biryani', 3); // cancelled: never revenue
    await http.patch(`/api/orders/${cancelled.id}/cancel`).set(customer.auth);
    await pastOrder(9001, 1, { menuItemId: naan.id, name: 'Garlic Naan', price: 100, qty: 5 }); // yesterday, 500
    await pastOrder(9002, 40, { menuItemId: biryani.id, name: 'Beef Biryani', price: 1000, qty: 1 }); // ~40 days ago, 1000

    const { body } = await http.get('/api/stats/sales').set(admin.auth);

    expect(body.totalOrders).toBe(5);
    expect(body.cancelledOrders).toBe(1);
    expect(body.totalRevenue).toBe(240 + 950 + 500 + 1000);
    expect(body.averageOrderValue).toBe(Math.round(2690 / 4));
    expect(body.today).toMatchObject({ key: dayKey(new Date(), TZ), revenue: 1190, orders: 2 });

    // This month includes yesterday only if yesterday is in the same month
    const yesterdaySameMonth = monthKey(new Date(Date.now() - DAY), TZ) === monthKey(new Date(), TZ);
    expect(body.month.revenue).toBe(1190 + (yesterdaySameMonth ? 500 : 0));

    // The daily chart: today and yesterday, other days zero
    expect(body.daily.at(-1)).toMatchObject({ revenue: 1190, orders: 2 });
    expect(body.daily.at(-2)).toMatchObject({ revenue: 500, orders: 1 });
    expect(body.daily.reduce((sum, d) => sum + d.revenue, 0)).toBe(1690);
    expect(body.monthly.reduce((sum, m) => sum + m.revenue, 0)).toBe(2690);

    // Best sellers by quantity (the cancelled 3 × Biryani does not count)
    expect(body.topItems.map((i) => [i.name, i.quantity, i.revenue])).toEqual([
      ['Garlic Naan', 7, 740],
      ['Beef Biryani', 2, 1950],
    ]);

    expect(body.statusCounts).toMatchObject({ placed: 2, cancelled: 1, completed: 2 });
    expect(body.recentOrders).toHaveLength(5);
    expect(body.recentOrders[0].id).toBe(cancelled.id); // newest first
  });
});
