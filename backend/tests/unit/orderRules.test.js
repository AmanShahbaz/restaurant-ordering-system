import { describe, it, expect } from 'vitest';
import { calculateTotals, isValidTransition, DELIVERY_FEE, FREE_DELIVERY_MIN } from '../../src/utils/orderRules.js';

describe('order status rules', () => {
  it.each([
    ['placed', 'preparing', true],
    ['preparing', 'ready', true],
    ['ready', 'completed', true],
    ['placed', 'cancelled', true],
    ['placed', 'ready', false], // skips a step
    ['ready', 'preparing', false], // goes backwards
    ['preparing', 'cancelled', false], // already cooking
    ['completed', undefined, false],
    ['cancelled', 'placed', false],
    ['placed', 'nonsense', false],
  ])('%s -> %s is allowed: %s', (from, to, expected) => {
    expect(isValidTransition(from, to)).toBe(expected);
  });
});

describe('order totals', () => {
  const lines = [{ price: 950, qty: 2 }, { price: 120, qty: 3 }];

  it('adds up the lines for pickup', () => {
    expect(calculateTotals(lines, 'pickup')).toEqual({ subtotal: 2260, deliveryFee: 0, total: 2260 });
  });

  it('adds the delivery fee for delivery', () => {
    expect(calculateTotals(lines, 'delivery').total).toBe(2260 + DELIVERY_FEE);
  });

  it('delivers free from Rs 3,000 (boundary value)', () => {
    const justUnder = [{ price: FREE_DELIVERY_MIN - 1, qty: 1 }];
    const exactly = [{ price: FREE_DELIVERY_MIN, qty: 1 }];
    expect(calculateTotals(justUnder, 'delivery').deliveryFee).toBe(DELIVERY_FEE);
    expect(calculateTotals(exactly, 'delivery').deliveryFee).toBe(0);
  });
});
