// Pure functions for the shopping cart.
// They never change the array they are given – they always return a new one.
// This keeps React state updates predictable and makes them easy to unit test.
import { CURRENCY } from '../config.js';

export const DELIVERY_FEE = 150;
export const FREE_DELIVERY_MIN = 3000; // same rule as the server

export function addItem(items, menuItem, qty = 1) {
  if (!Number.isInteger(qty) || qty < 1) {
    throw new Error('Quantity must be a positive whole number');
  }
  const existing = items.find((i) => i.menuItemId === menuItem.id);
  if (existing) {
    return items.map((i) =>
      i.menuItemId === menuItem.id ? { ...i, qty: i.qty + qty } : i
    );
  }
  return [
    ...items,
    { menuItemId: menuItem.id, name: menuItem.name, price: menuItem.price, qty },
  ];
}

export function updateQuantity(items, menuItemId, qty) {
  if (qty <= 0) return removeItem(items, menuItemId);
  return items.map((i) => (i.menuItemId === menuItemId ? { ...i, qty } : i));
}

export function removeItem(items, menuItemId) {
  return items.filter((i) => i.menuItemId !== menuItemId);
}

// A saved cart can be days old. Show the current names and prices, and mark
// dishes that are sold out or were deleted.
export function syncWithMenu(items, menu) {
  return items.map((i) => {
    const dish = menu.find((m) => m.id === i.menuItemId);
    if (!dish) return { ...i, available: false };
    return { ...i, name: dish.name, price: dish.price, available: dish.available };
  });
}

export function itemCount(items) {
  return items.reduce((sum, i) => sum + i.qty, 0);
}

export function subtotal(items) {
  return items.reduce((sum, i) => sum + i.price * i.qty, 0);
}

export function deliveryFee(items, orderType) {
  if (orderType !== 'delivery' || items.length === 0) return 0;
  return subtotal(items) >= FREE_DELIVERY_MIN ? 0 : DELIVERY_FEE;
}

// How much more the customer must add to get free delivery (0 = already free)
export function amountToFreeDelivery(items) {
  return Math.max(0, FREE_DELIVERY_MIN - subtotal(items));
}

export function orderTotal(items, orderType) {
  return subtotal(items) + deliveryFee(items, orderType);
}

export function formatPrice(amount) {
  const rounded = Math.round(Number(amount) || 0);
  return `${CURRENCY} ${String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}
