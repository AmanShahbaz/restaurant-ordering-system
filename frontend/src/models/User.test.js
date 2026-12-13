import { describe, it, expect } from 'vitest';
import { createUser, Customer, Staff, Admin } from './User.js';

describe('User classes', () => {
  it('creates the right class for each role', () => {
    expect(createUser({ id: '1', role: 'customer' })).toBeInstanceOf(Customer);
    expect(createUser({ id: '2', role: 'staff' })).toBeInstanceOf(Staff);
    expect(createUser({ id: '3', role: 'admin' })).toBeInstanceOf(Admin);
    expect(() => createUser({ role: 'hacker' })).toThrow();
  });

  it('gives each role different page access', () => {
    const customer = createUser({ role: 'customer' });
    const staff = createUser({ role: 'staff' });
    const admin = createUser({ role: 'admin' });

    expect(customer.canAccess('/cart')).toBe(true);
    expect(customer.canAccess('/kitchen')).toBe(false);
    expect(staff.canAccess('/kitchen')).toBe(true);
    expect(staff.canAccess('/admin/menu')).toBe(false);
    expect(staff.canAccess('/admin/users')).toBe(false);
    expect(admin.canAccess('/kitchen')).toBe(true); // inherited from Staff
    expect(admin.canAccess('/admin/menu')).toBe(true);
    expect(admin.canAccess('/admin/users')).toBe(true);
    expect(admin.canAccess('/admin/feedback')).toBe(true);
    expect(staff.canAccess('/admin/feedback')).toBe(false);
    expect(admin.canAccess('/admin/dashboard')).toBe(true);
    expect(staff.canAccess('/admin/dashboard')).toBe(false);
  });

  it('sends each role to its own home page', () => {
    expect(createUser({ role: 'customer' }).homeRoute).toBe('/menu');
    expect(createUser({ role: 'staff' }).homeRoute).toBe('/kitchen');
    expect(createUser({ role: 'admin' }).homeRoute).toBe('/admin/dashboard');
  });
});
