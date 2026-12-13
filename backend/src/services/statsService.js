// Sales figures for the admin dashboard, calculated from the orders in
// MongoDB with aggregation pipelines. Cancelled orders are counted as orders
// but never as revenue.
import { Order } from '../models/Order.js';
import { config } from '../config.js';
import { dayKey, fillSeries, lastDays, lastMonths, monthKey } from '../utils/salesDates.js';
import { PAYMENT_METHODS } from '../utils/paymentRules.js';

export const DAYS_SHOWN = 14;
export const MONTHS_SHOWN = 12;
const TOP_ITEMS = 5;
const RECENT_ORDERS = 5;

const notCancelled = { status: { $ne: 'cancelled' } };
const sumRevenue = { revenue: { $sum: '$total' }, orders: { $sum: 1 } };

function groupBy(format, since, timeZone) {
  return Order.aggregate([
    { $match: { ...notCancelled, createdAt: { $gte: since } } },
    { $group: { _id: { $dateToString: { format, date: '$createdAt', timezone: timeZone } }, ...sumRevenue } },
  ]);
}

export async function getSalesStats(now = new Date(), timeZone = config.timezone) {
  const days = lastDays(now, DAYS_SHOWN, timeZone);
  const months = lastMonths(now, MONTHS_SHOWN, timeZone);
  // Start a little early; the grouping by local date decides what counts
  const daySince = new Date(now.getTime() - (DAYS_SHOWN + 1) * 24 * 3600 * 1000);
  const monthSince = new Date(now.getTime() - (MONTHS_SHOWN * 31 + 1) * 24 * 3600 * 1000);

  const [dailyRows, monthlyRows, statusRows, allTime, topItems, recentOrders, paymentRows] = await Promise.all([
    groupBy('%Y-%m-%d', daySince, timeZone),
    groupBy('%Y-%m', monthSince, timeZone),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([{ $match: notCancelled }, { $group: { _id: null, ...sumRevenue } }]),
    Order.aggregate([
      { $match: notCancelled },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.menuItemId',
          name: { $last: '$items.name' },
          quantity: { $sum: '$items.qty' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } },
        },
      },
      { $sort: { quantity: -1, revenue: -1 } },
      { $limit: TOP_ITEMS },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(RECENT_ORDERS),
    Order.aggregate([
      { $match: notCancelled },
      { $group: { _id: { $ifNull: ['$paymentMethod', 'cash'] }, ...sumRevenue } },
    ]),
  ]);

  const daily = fillSeries(days, dailyRows);
  const monthly = fillSeries(months, monthlyRows);
  const statusCounts = Object.fromEntries(statusRows.map((r) => [r._id, r.count]));
  const totalOrders = statusRows.reduce((sum, r) => sum + r.count, 0);
  const paid = allTime[0] || { revenue: 0, orders: 0 };

  return {
    timeZone,
    today: daily.find((d) => d.key === dayKey(now, timeZone)),
    month: monthly.find((m) => m.key === monthKey(now, timeZone)),
    totalOrders,
    cancelledOrders: statusCounts.cancelled || 0,
    totalRevenue: paid.revenue,
    averageOrderValue: paid.orders ? Math.round(paid.revenue / paid.orders) : 0,
    statusCounts,
    daily,
    monthly,
    topItems: topItems.map(({ _id, name, quantity, revenue }) => ({ menuItemId: String(_id), name, quantity, revenue })),
    recentOrders,
    // Every method, in a fixed order, with zeros for methods not used yet
    paymentMethods: PAYMENT_METHODS.map((method) => {
      const row = paymentRows.find((r) => r._id === method);
      return { method, revenue: row?.revenue ?? 0, orders: row?.orders ?? 0 };
    }),
  };
}
