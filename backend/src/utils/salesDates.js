// Pure date helpers for the sales dashboard. Sales are grouped by the
// restaurant's local calendar day and month (config.timezone), not UTC, so an
// order placed at 1 am in Lahore counts for that Lahore day.

// "2026-12-14" for the given moment in the given time zone
export function dayKey(date, timeZone) {
  // en-CA formats dates as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

// "2026-12"
export function monthKey(date, timeZone) {
  return dayKey(date, timeZone).slice(0, 7);
}

// The last `count` day keys ending today, oldest first
export function lastDays(now, count, timeZone) {
  const [y, m, d] = dayKey(now, timeZone).split('-').map(Number);
  return Array.from({ length: count }, (_, i) => {
    // Noon UTC never crosses a date line, so the calendar date stays correct
    const date = new Date(Date.UTC(y, m - 1, d - (count - 1 - i), 12));
    return date.toISOString().slice(0, 10);
  });
}

// The last `count` month keys ending this month, oldest first
export function lastMonths(now, count, timeZone) {
  const [y, m] = monthKey(now, timeZone).split('-').map(Number);
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(y, m - 1 - (count - 1 - i), 15));
    return date.toISOString().slice(0, 7);
  });
}

// Turns [{ _id: key, revenue, orders }] from MongoDB into one entry per key,
// with zeros for days or months that had no sales
export function fillSeries(keys, rows) {
  const byKey = new Map(rows.map((r) => [r._id, r]));
  return keys.map((key) => ({ key, revenue: byKey.get(key)?.revenue ?? 0, orders: byKey.get(key)?.orders ?? 0 }));
}
