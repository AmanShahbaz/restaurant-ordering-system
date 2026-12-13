import { describe, it, expect } from 'vitest';
import { cleanFeedback, cleanLogin, cleanMenuItem, cleanOrder, cleanRegistration } from '../../src/utils/validation.js';

const order = { orderType: 'pickup', phone: '03001234567', items: [{ menuItemId: 'a', qty: 1 }] };

describe('registration and login', () => {
  it('trims the name and lower-cases the email', () => {
    const clean = cleanRegistration({ name: ' Ali ', email: ' Ali@Demo.com ', password: 'secret1' });
    expect(clean).toEqual({ name: 'Ali', email: 'ali@demo.com', password: 'secret1' });
  });

  it('drops unexpected fields such as role', () => {
    const clean = cleanRegistration({ name: 'Ali', email: 'ali@demo.com', password: 'secret1', role: 'admin' });
    expect(clean).not.toHaveProperty('role');
  });

  it('rejects short passwords and bad emails', () => {
    expect(() => cleanRegistration({ name: 'Ali', email: 'ali@demo.com', password: '123' })).toThrow('at least 6');
    expect(() => cleanRegistration({ name: 'Ali', email: 'ali', password: 'secret1' })).toThrow('valid email');
  });

  it('rejects objects instead of text (NoSQL injection)', () => {
    expect(() => cleanLogin({ email: { $ne: null }, password: { $ne: null } })).toThrow();
    expect(() => cleanLogin(undefined)).toThrow();
  });
});

describe('menu items', () => {
  it.each([0, -5, 'abc', undefined, Infinity])('rejects the price %s', (price) => {
    expect(() => cleanMenuItem({ name: 'Naan', price, categoryId: 'c' })).toThrow('Price');
  });

  it('fills in defaults', () => {
    const item = cleanMenuItem({ name: 'Naan', price: '120', categoryId: 'c' });
    expect(item).toMatchObject({ price: 120, description: '', available: true });
  });
});

describe('dish photos', () => {
  const dish = { name: 'Naan', price: 120, categoryId: 'c' };

  it.each(['/images/dishes/garlic-naan.jpg', '/api/images/0123456789abcdef01234567', ''])('accepts %j', (imageUrl) => {
    expect(cleanMenuItem({ ...dish, imageUrl }).imageUrl).toBe(imageUrl);
  });

  it.each(['https://evil.example/a.jpg', 'javascript:alert(1)', '/images/dishes/../../x.jpg', { $ne: 1 }])('rejects %j', (imageUrl) => {
    expect(() => cleanMenuItem({ ...dish, imageUrl })).toThrow('Invalid photo');
  });
});

describe('feedback', () => {
  const ok = { name: 'Sara', email: 'Sara@Example.com', rating: 4, message: 'Very tasty' };

  it('accepts good feedback and lower-cases the email', () => {
    expect(cleanFeedback(ok)).toEqual({ ...ok, email: 'sara@example.com' });
  });

  it.each([0, 6, 3.5, '5', undefined])('rejects the rating %j', (rating) => {
    expect(() => cleanFeedback({ ...ok, rating })).toThrow('rating');
  });
});

describe('orders', () => {
  it('rejects an empty cart', () => {
    expect(() => cleanOrder({ ...order, items: [] })).toThrow('cart is empty');
  });

  it.each([0, -1, 1.5, '2', 51])('rejects the quantity %s', (qty) => {
    expect(() => cleanOrder({ ...order, items: [{ menuItemId: 'a', qty }] })).toThrow();
  });

  it('merges repeated dishes into one line', () => {
    const items = [{ menuItemId: 'a', qty: 1 }, { menuItemId: 'b', qty: 1 }, { menuItemId: 'a', qty: 2 }];
    expect(cleanOrder({ ...order, items }).items).toEqual([{ menuItemId: 'a', qty: 3 }, { menuItemId: 'b', qty: 1 }]);
  });

  it('needs an address for delivery but ignores it for pickup', () => {
    expect(() => cleanOrder({ ...order, orderType: 'delivery' })).toThrow('address');
    expect(cleanOrder({ ...order, address: '12 Mall Road' }).address).toBe('');
  });
});
