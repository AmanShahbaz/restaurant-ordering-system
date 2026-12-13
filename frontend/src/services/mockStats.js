// Mock mode only: the same sales figures the server calculates in
// backend/src/services/statsService.js, worked out from the orders stored in
// the browser (using the browser's own time zone).
const DAYS = 14;
const MONTHS = 12;

const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monthKey = (d) => dayKey(d).slice(0, 7);

function series(keys, orders, keyOf) {
  return keys.map((key) => {
    const matching = orders.filter((o) => keyOf(new Date(o.createdAt)) === key);
    return { key, revenue: matching.reduce((s, o) => s + o.total, 0), orders: matching.length };
  });
}

export function salesStatsFrom(allOrders, now) {
  const paid = allOrders.filter((o) => o.status !== 'cancelled');
  const days = Array.from({ length: DAYS }, (_, i) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (DAYS - 1 - i))));
  const months = Array.from({ length: MONTHS }, (_, i) => monthKey(new Date(now.getFullYear(), now.getMonth() - (MONTHS - 1 - i), 1)));
  const daily = series(days, paid, dayKey);
  const monthly = series(months, paid, monthKey);

  const items = new Map();
  for (const o of paid) {
    for (const l of o.items) {
      const t = items.get(l.menuItemId) || { menuItemId: l.menuItemId, name: l.name, quantity: 0, revenue: 0 };
      t.quantity += l.qty;
      t.revenue += l.price * l.qty;
      items.set(l.menuItemId, t);
    }
  }
  const statusCounts = {};
  for (const o of allOrders) statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
  const totalRevenue = paid.reduce((s, o) => s + o.total, 0);

  return {
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    today: daily[daily.length - 1],
    month: monthly[monthly.length - 1],
    totalOrders: allOrders.length,
    cancelledOrders: statusCounts.cancelled || 0,
    totalRevenue,
    averageOrderValue: paid.length ? Math.round(totalRevenue / paid.length) : 0,
    statusCounts,
    daily,
    monthly,
    topItems: [...items.values()].sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue).slice(0, 5),
    paymentMethods: ['cash', 'card_on_delivery', 'online', 'card'].map((method) => {
      const matching = paid.filter((o) => (o.paymentMethod || 'cash') === method);
      return { method, revenue: matching.reduce((s, o) => s + o.total, 0), orders: matching.length };
    }),
    recentOrders: [...allOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
  };
}
