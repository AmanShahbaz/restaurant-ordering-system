import { describe, it, expect } from 'vitest';
import { billLines, billNumber, deliveryLabel, paymentNote } from './bill.js';
import { formatPrice } from './cart.js';

const order = {
  number: 1042,
  orderType: 'delivery',
  deliveryFee: 150,
  items: [
    { name: 'Beef Biryani', price: 950, qty: 2 },
    { name: 'Garlic Naan', price: 120, qty: 3 },
  ],
};

describe('bill', () => {
  it('works out each line total from the price charged and the quantity', () => {
    expect(billLines(order)).toEqual([
      { name: 'Beef Biryani', qty: 2, price: 950, total: 1900 },
      { name: 'Garlic Naan', qty: 3, price: 120, total: 360 },
    ]);
  });

  it('shows the delivery fee, "Free", or nothing for pickup', () => {
    expect(deliveryLabel(order, formatPrice)).toBe('Rs 150');
    expect(deliveryLabel({ ...order, deliveryFee: 0 }, formatPrice)).toBe('Free');
    expect(deliveryLabel({ ...order, orderType: 'pickup', deliveryFee: 0 }, formatPrice)).toBeNull();
  });

  it('says how the bill is paid', () => {
    expect(paymentNote(order)).toBe('Cash on delivery – To pay on delivery');
    expect(paymentNote({ ...order, orderType: 'pickup', paymentMethod: 'card_on_delivery' })).toBe('Card at pickup – To pay at pickup');
    expect(paymentNote({ ...order, paymentMethod: 'card', paymentStatus: 'paid' })).toBe('Card payment – Paid');
  });

  it('gives a padded bill number', () => {
    expect(billNumber(order)).toBe('SR-001042');
  });
});
