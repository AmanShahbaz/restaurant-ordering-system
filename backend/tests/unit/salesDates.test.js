import { describe, it, expect } from 'vitest';
import { dayKey, fillSeries, lastDays, lastMonths, monthKey } from '../../src/utils/salesDates.js';

const TZ = 'Asia/Karachi'; // UTC+5

describe('sales date helpers', () => {
  it('uses the restaurant time zone, not UTC, to decide the day', () => {
    const lateEveningUtc = new Date('2026-12-13T20:30:00Z'); // 01:30 on 14 Dec in Lahore
    expect(dayKey(lateEveningUtc, 'UTC')).toBe('2026-12-13');
    expect(dayKey(lateEveningUtc, TZ)).toBe('2026-12-14');
    expect(monthKey(new Date('2026-11-30T19:30:00Z'), TZ)).toBe('2026-12');
  });

  it('lists the last days across a month boundary, oldest first', () => {
    expect(lastDays(new Date('2026-03-02T08:00:00Z'), 4, TZ)).toEqual(['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-02']);
  });

  it('lists the last months across a year boundary', () => {
    expect(lastMonths(new Date('2027-01-31T10:00:00Z'), 3, TZ)).toEqual(['2026-11', '2026-12', '2027-01']);
  });

  it('fills days with no sales with zeros', () => {
    const rows = [{ _id: '2026-12-02', revenue: 950, orders: 1 }];
    expect(fillSeries(['2026-12-01', '2026-12-02'], rows)).toEqual([
      { key: '2026-12-01', revenue: 0, orders: 0 },
      { key: '2026-12-02', revenue: 950, orders: 1 },
    ]);
  });
});
