import { paymentMethodLabel, paymentStatusLabel } from '../utils/payment.js';

const ICONS = { paid: '✅', unpaid: '⏳', refunded: '↩️' };

// "Card payment · ✅ Paid" – how an order is paid and whether it has been
export default function PaymentTag({ order, showMethod = true }) {
  const status = order.paymentStatus || 'unpaid';
  return (
    <span className="payment-tag">
      {showMethod && <span className="small">{paymentMethodLabel(order)}</span>}
      <span className={`pay-tag ${status}`}>
        <span aria-hidden="true">{ICONS[status]}</span> {paymentStatusLabel(order)}
      </span>
    </span>
  );
}
