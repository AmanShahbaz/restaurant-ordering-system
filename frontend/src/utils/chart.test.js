import { describe, it, expect } from 'vitest';
import { dayLabel, formatAxis, monthLabel, niceTicks } from './chart.js';

describe('chart helpers', () => {
  it('picks round axis steps that reach the maximum', () => {
    expect(niceTicks(1190)).toEqual([0, 500, 1000, 1500]);
    expect(niceTicks(4000)).toEqual([0, 1000, 2000, 3000, 4000]);
    expect(niceTicks(23)).toEqual([0, 10, 20, 30]);
  });

  it('still draws an axis when there are no sales', () => {
    expect(niceTicks(0)).toEqual([0, 1]);
  });

  it('formats axis numbers compactly only when they are large', () => {
    expect(formatAxis(2500)).toBe('2,500');
    expect(formatAxis(25000)).toBe('25K');
    expect(formatAxis(1500000)).toBe('1.5M');
  });

  it('turns date keys into short labels', () => {
    expect(dayLabel('2026-12-04')).toBe('4 Dec');
    expect(monthLabel('2027-01')).toBe('Jan 27');
  });
});
