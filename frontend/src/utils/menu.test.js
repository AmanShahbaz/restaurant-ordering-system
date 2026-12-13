import { describe, it, expect } from 'vitest';
import { categoryPath, filterDishes } from './menu.js';

const items = [
  { id: '1', name: 'Zinger Burger', description: 'Crispy chicken', categoryId: 'burgers' },
  { id: '2', name: 'Smash Beef Burger', description: 'Two patties', categoryId: 'burgers' },
  { id: '3', name: 'Margherita Pizza', description: 'Tomato and basil', categoryId: 'pizza' },
];

describe('menu filtering', () => {
  it('shows only the chosen category', () => {
    expect(filterDishes(items, 'pizza', '').map((i) => i.id)).toEqual(['3']);
    expect(filterDishes(items, 'all', '')).toHaveLength(3);
  });

  it('combines the category with a case-insensitive search of name and description', () => {
    expect(filterDishes(items, 'burgers', 'CHICKEN').map((i) => i.id)).toEqual(['1']);
    expect(filterDishes(items, 'all', ' basil ').map((i) => i.id)).toEqual(['3']);
    expect(filterDishes(items, 'pizza', 'burger')).toEqual([]);
  });

  it('builds the address for a category', () => {
    expect(categoryPath('all')).toBe('/menu');
    expect(categoryPath('c5')).toBe('/menu?category=c5');
  });
});
