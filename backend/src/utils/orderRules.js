// Pure business rules for orders: no database and no Express, so they are
// easy to unit test.
export const ORDER_FLOW = ['placed', 'preparing', 'ready', 'completed'];
export const ORDER_STATUSES = [...ORDER_FLOW, 'cancelled'];
export const DELIVERY_FEE = 150;
export const FREE_DELIVERY_MIN = 3000; // orders of Rs 3,000 or more deliver free

// Orders move one step at a time and can only be cancelled while "placed".
export function isValidTransition(from, to) {
  if (to === 'cancelled') return from === 'placed';
  const i = ORDER_FLOW.indexOf(from);
  return i !== -1 && i + 1 < ORDER_FLOW.length && ORDER_FLOW[i + 1] === to;
}

export function calculateTotals(lines, orderType) {
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
  const deliveryFee = orderType === 'delivery' && subtotal < FREE_DELIVERY_MIN ? DELIVERY_FEE : 0;
  return { subtotal, deliveryFee, total: subtotal + deliveryFee };
}
