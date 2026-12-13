// Payment methods shown at checkout, and how an order's payment is described.
// Must match backend/src/utils/paymentRules.js.
export const PAYMENT_METHODS = ['cash', 'card_on_delivery', 'online', 'card'];
export const isPrepaid = (method) => method === 'online' || method === 'card';

// Text depends on pickup or delivery ("Cash on delivery" / "Cash at pickup")
export function paymentOptions(orderType) {
  const handOver = orderType === 'delivery' ? 'on delivery' : 'at pickup';
  return [
    { id: 'cash', icon: '💵', label: `Cash ${handOver}`, hint: 'Pay in cash when you get your food' },
    { id: 'card_on_delivery', icon: '💳', label: `Card ${handOver}`, hint: 'Pay by card with our card machine' },
    { id: 'online', icon: '🌐', label: 'Online payment', hint: 'Bank transfer, JazzCash or Easypaisa – pay now' },
    { id: 'card', icon: '💳', label: 'Card payment', hint: 'Debit or credit card – pay now' },
  ];
}

// Name of the method used for an order, e.g. "Card on delivery"
export function paymentMethodLabel(order) {
  const option = paymentOptions(order.orderType).find((o) => o.id === (order.paymentMethod || 'cash'));
  return option ? option.label : order.paymentMethod;
}

// e.g. "Paid", "Refunded", "To pay on delivery"
export function paymentStatusLabel(order) {
  if (order.paymentStatus === 'paid') return 'Paid';
  if (order.paymentStatus === 'refunded') return 'Refunded';
  return order.orderType === 'delivery' ? 'To pay on delivery' : 'To pay at pickup';
}

// Checkout check: one of the four methods must be chosen
export function validatePaymentMethod(method) {
  return PAYMENT_METHODS.includes(method) ? '' : 'Choose a payment method';
}
