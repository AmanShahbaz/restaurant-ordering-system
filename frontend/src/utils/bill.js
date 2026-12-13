// Pure helpers for the printed bill (no React, easy to unit test).

// One row per dish, with its line total
export function billLines(order) {
  return order.items.map((i) => ({ name: i.name, qty: i.qty, price: i.price, total: i.price * i.qty }));
}

// How the customer pays (the system takes payment in person)
export function paymentNote(order) {
  return order.orderType === 'delivery' ? 'Cash on delivery' : 'Pay on collection';
}

// "Free" for a delivery that qualified for free delivery
export function deliveryLabel(order, formatPrice) {
  if (order.orderType !== 'delivery') return null;
  return order.deliveryFee > 0 ? formatPrice(order.deliveryFee) : 'Free';
}

// Bill number shown on the receipt, e.g. "SR-001042"
export function billNumber(order) {
  return `SR-${String(order.number).padStart(6, '0')}`;
}
