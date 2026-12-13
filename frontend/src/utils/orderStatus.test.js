import { describe, it, expect } from 'vitest';
import { nextStatus, canCancel, isActive, isValidTransition, progressPercent } from './orderStatus.js';

describe('order status flow', () => {
  it('moves through placed -> preparing -> ready -> completed', () => {
    expect(nextStatus('placed')).toBe('preparing');
    expect(nextStatus('preparing')).toBe('ready');
    expect(nextStatus('ready')).toBe('completed');
    expect(nextStatus('completed')).toBeNull();
  });

  it('only allows cancelling a placed order', () => {
    expect(canCancel('placed')).toBe(true);
    expect(canCancel('preparing')).toBe(false);
  });

  it('rejects skipping steps', () => {
    expect(isValidTransition('placed', 'ready')).toBe(false);
    expect(isValidTransition('placed', 'preparing')).toBe(true);
    expect(isValidTransition('ready', 'cancelled')).toBe(false);
  });

  it('knows which orders are still active', () => {
    expect(isActive('preparing')).toBe(true);
    expect(isActive('completed')).toBe(false);
    expect(isActive('cancelled')).toBe(false);
  });

  it('reports progress as a percentage', () => {
    expect(progressPercent('placed')).toBe(0);
    expect(progressPercent('completed')).toBe(100);
    expect(progressPercent('cancelled')).toBe(0);
  });
});
