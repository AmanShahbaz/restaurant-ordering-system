import { describe, it, expect } from 'vitest';
import { splitHash } from './useHashRoute.js';

describe('hash router', () => {
  it('separates the path from the query string', () => {
    const { path, query } = splitHash('#/menu?category=c5');
    expect(path).toBe('/menu');
    expect(query.get('category')).toBe('c5');
  });

  it('treats an empty hash as the home path', () => {
    expect(splitHash('').path).toBe('/');
    expect(splitHash('#').path).toBe('/');
    expect(splitHash('#/kitchen').query.get('category')).toBeNull();
  });
});
