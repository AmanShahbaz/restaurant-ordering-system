// Pure payment rules (no database, easy to unit test).
//
//   cash              pay cash on delivery / at pickup      → unpaid until completed
//   card_on_delivery  card machine on delivery / at pickup  → unpaid until completed
//   online            pay now online (bank / wallet)        → paid when the order is placed
//   card              pay now by card                        → paid when the order is placed
export const PAYMENT_METHODS = ['cash', 'card_on_delivery', 'online', 'card'];
export const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded'];
export const PREPAID_METHODS = ['online', 'card'];

export const isPrepaid = (method) => PREPAID_METHODS.includes(method);

// What happens to the payment when an order changes status:
// - money is collected when a pay-on-delivery order is completed
// - an order that was paid in advance is refunded if it is cancelled
export function paymentAfterStatusChange(paymentStatus, newStatus) {
  if (newStatus === 'completed' && paymentStatus === 'unpaid') return 'paid';
  if (newStatus === 'cancelled' && paymentStatus === 'paid') return 'refunded';
  return paymentStatus;
}
