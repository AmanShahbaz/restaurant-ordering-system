import { describe, it, expect } from 'vitest';
import { validateRegistration, validateMenuItem, validateCheckout, isValidEmail, validateFeedback, checkPhotoFile } from './validation.js';

describe('validation', () => {
  it('checks email format', () => {
    expect(isValidEmail('sara@demo.com')).toBe(true);
    expect(isValidEmail('sara@demo')).toBe(false);
  });

  it('accepts a valid registration', () => {
    const errors = validateRegistration({ name: 'Sara', email: 'sara@demo.com', password: 'secret1', confirm: 'secret1' });
    expect(errors).toEqual({});
  });

  it('reports every problem in a bad registration', () => {
    const errors = validateRegistration({ name: 'S', email: 'bad', password: '123', confirm: '456' });
    expect(Object.keys(errors).sort()).toEqual(['confirm', 'email', 'name', 'password']);
  });

  it('requires a positive price and a category for menu items', () => {
    expect(validateMenuItem({ name: 'Naan', price: '0', categoryId: '' })).toHaveProperty('price');
    expect(validateMenuItem({ name: 'Naan', price: '0', categoryId: '' })).toHaveProperty('categoryId');
    expect(validateMenuItem({ name: 'Naan', price: '120', categoryId: 'c2' })).toEqual({});
  });

  it('needs an address for delivery but not for pickup', () => {
    expect(validateCheckout({ orderType: 'delivery', address: '', phone: '03001234567', paymentMethod: 'cash' })).toHaveProperty('address');
    expect(validateCheckout({ orderType: 'pickup', address: '', phone: '03001234567', paymentMethod: 'cash' })).toEqual({});
    expect(validateCheckout({ orderType: 'pickup', address: '', phone: '03001234567' })).toHaveProperty('paymentMethod');
  });
});

describe('feedback and photos', () => {
  it('needs a rating and a message', () => {
    const errors = validateFeedback({ name: 'Sara', email: 'sara@demo.com', rating: 0, message: '' });
    expect(Object.keys(errors).sort()).toEqual(['message', 'rating']);
  });

  it('accepts small JPG/PNG/WebP photos only', () => {
    expect(checkPhotoFile({ type: 'image/jpeg', size: 500_000 })).toBe('');
    expect(checkPhotoFile({ type: 'image/gif', size: 500_000 })).toMatch('JPG');
    expect(checkPhotoFile({ type: 'image/png', size: 3_000_000 })).toMatch('2 MB');
  });
});
