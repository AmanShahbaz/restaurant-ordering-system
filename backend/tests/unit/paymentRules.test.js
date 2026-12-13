import { describe, it, expect } from 'vitest';
import { isPrepaid, paymentAfterStatusChange } from '../../src/utils/paymentRules.js';
import { cleanOrder } from '../../src/utils/validation.js';

const order = { orderType: 'pickup', phone: '03001234567', items: [{ menuItemId: 'a', qty: 1 }] };

describe('payment rules', () => {
  it('knows which methods are paid in advance', () => {
    expect(['cash', 'card_on_delivery', 'online', 'card'].map(isPrepaid)).toEqual([false, false, true, true]);
  });

  it.each([
    ['unpaid', 'preparing', 'unpaid'],
    ['unpaid', 'completed', 'paid'], // cash or card collected on hand-over
    ['paid', 'completed', 'paid'],
    ['paid', 'cancelled', 'refunded'], // paid online, then cancelled
    ['unpaid', 'cancelled', 'unpaid'], // nothing to refund
  ])('%s + order %s → %s', (payment, status, expected) => {
    expect(paymentAfterStatusChange(payment, status)).toBe(expected);
  });

  it('accepts the four methods, defaults to cash, and rejects anything else', () => {
    expect(cleanOrder(order).paymentMethod).toBe('cash');
    expect(cleanOrder({ ...order, paymentMethod: 'card_on_delivery' }).paymentMethod).toBe('card_on_delivery');
    expect(() => cleanOrder({ ...order, paymentMethod: 'bitcoin' })).toThrow('payment method');
    expect(() => cleanOrder({ ...order, paymentMethod: { $ne: 'cash' } })).toThrow('payment method');
  });
});
