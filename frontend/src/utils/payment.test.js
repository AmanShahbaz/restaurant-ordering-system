import { describe, it, expect } from 'vitest';
import { isPrepaid, paymentMethodLabel, paymentOptions, paymentStatusLabel, validatePaymentMethod } from './payment.js';

describe('payment methods', () => {
  it('offers four methods, worded for pickup or delivery', () => {
    expect(paymentOptions('delivery').map((o) => o.label)).toEqual(['Cash on delivery', 'Card on delivery', 'Online payment', 'Card payment']);
    expect(paymentOptions('pickup')[1].label).toBe('Card at pickup');
  });

  it('knows which methods are paid now', () => {
    expect(['cash', 'card_on_delivery', 'online', 'card'].map(isPrepaid)).toEqual([false, false, true, true]);
  });

  it('describes an order’s payment', () => {
    expect(paymentMethodLabel({ orderType: 'delivery', paymentMethod: 'card_on_delivery' })).toBe('Card on delivery');
    expect(paymentMethodLabel({ orderType: 'pickup' })).toBe('Cash at pickup'); // older orders
    expect(paymentStatusLabel({ orderType: 'delivery', paymentStatus: 'unpaid' })).toBe('To pay on delivery');
    expect(paymentStatusLabel({ paymentStatus: 'paid' })).toBe('Paid');
    expect(paymentStatusLabel({ paymentStatus: 'refunded' })).toBe('Refunded');
  });

  it('requires a valid method at checkout', () => {
    expect(validatePaymentMethod('online')).toBe('');
    expect(validatePaymentMethod('')).toMatch('payment method');
  });
});
