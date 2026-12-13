import { describe, it, expect } from 'vitest';
import { addItem, updateQuantity, removeItem, itemCount, subtotal, orderTotal, formatPrice, syncWithMenu, deliveryFee, amountToFreeDelivery, DELIVERY_FEE } from './cart.js';

const biryani = { id: 'm4', name: 'Beef Biryani', price: 950 };
const naan = { id: 'm6', name: 'Garlic Naan', price: 120 };

describe('cart', () => {
  it('adds a new item with quantity 1', () => {
    const items = addItem([], biryani);
    expect(items).toEqual([{ menuItemId: 'm4', name: 'Beef Biryani', price: 950, qty: 1 }]);
  });

  it('increases quantity when the same item is added again', () => {
    const items = addItem(addItem([], biryani), biryani, 2);
    expect(items).toHaveLength(1);
    expect(items[0].qty).toBe(3);
  });

  it('does not change the original array (immutability)', () => {
    const original = addItem([], biryani);
    addItem(original, naan);
    expect(original).toHaveLength(1);
  });

  it('rejects invalid quantities', () => {
    expect(() => addItem([], biryani, 0)).toThrow();
    expect(() => addItem([], biryani, 1.5)).toThrow();
  });

  it('removes an item when its quantity is set to 0', () => {
    const items = updateQuantity(addItem([], biryani), 'm4', 0);
    expect(items).toEqual([]);
  });

  it('removes an item by id', () => {
    const items = removeItem(addItem(addItem([], biryani), naan), 'm4');
    expect(items.map((i) => i.menuItemId)).toEqual(['m6']);
  });

  it('calculates count, subtotal and totals', () => {
    const items = addItem(addItem([], biryani, 2), naan, 3); // 1900 + 360
    expect(itemCount(items)).toBe(5);
    expect(subtotal(items)).toBe(2260);
    expect(orderTotal(items, 'pickup')).toBe(2260);
    expect(orderTotal(items, 'delivery')).toBe(2260 + DELIVERY_FEE);
  });

  it('delivers free from Rs 3,000', () => {
    const under = addItem([], biryani, 3); // 2850
    const over = addItem([], biryani, 4); // 3800
    expect(deliveryFee(under, 'delivery')).toBe(DELIVERY_FEE);
    expect(amountToFreeDelivery(under)).toBe(150);
    expect(deliveryFee(over, 'delivery')).toBe(0);
    expect(amountToFreeDelivery(over)).toBe(0);
  });

  it('charges no delivery fee for an empty cart', () => {
    expect(orderTotal([], 'delivery')).toBe(0);
  });

  it('updates an old cart from the current menu', () => {
    const items = addItem(addItem([], biryani), naan);
    const synced = syncWithMenu(items, [{ ...biryani, price: 1000, available: true }]);
    expect(synced[0]).toMatchObject({ price: 1000, available: true });
    expect(synced[1]).toMatchObject({ name: 'Garlic Naan', available: false }); // deleted dish
  });

  it('formats prices in rupees with thousands separators', () => {
    expect(formatPrice(1450)).toBe('Rs 1,450');
    expect(formatPrice(120)).toBe('Rs 120');
  });
});
