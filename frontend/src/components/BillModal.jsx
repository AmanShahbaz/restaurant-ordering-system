import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { CONTACT, RESTAURANT_NAME } from '../config.js';
import { formatPrice } from '../utils/cart.js';
import { STATUS_LABELS } from '../utils/orderStatus.js';
import { billLines, billNumber, deliveryLabel, paymentNote } from '../utils/bill.js';

// The receipt itself. Only this part is printed (see "Printing" in styles.css).
export function Bill({ order }) {
  const delivery = deliveryLabel(order, formatPrice);
  const placed = new Date(order.createdAt);
  return (
    <div className="bill" id="printable-bill">
      <header className="bill-head">
        <div className="bill-brand">🌶️ {RESTAURANT_NAME}</div>
        <div>{CONTACT.address}</div>
        <div>Tel {CONTACT.phone}</div>
      </header>

      <div className="bill-title">{order.status === 'cancelled' ? 'CANCELLED ORDER' : 'BILL / RECEIPT'}</div>

      <dl className="bill-meta">
        <dt>Bill no.</dt>
        <dd>{billNumber(order)}</dd>
        <dt>Order</dt>
        <dd>#{order.number}</dd>
        <dt>Date</dt>
        <dd>{placed.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}</dd>
        <dt>Time</dt>
        <dd>{placed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</dd>
        <dt>Customer</dt>
        <dd>{order.customerName}</dd>
        <dt>Phone</dt>
        <dd>{order.phone}</dd>
        <dt>Type</dt>
        <dd>{order.orderType === 'delivery' ? 'Delivery' : 'Pickup'}</dd>
        {order.orderType === 'delivery' && (
          <>
            <dt>Address</dt>
            <dd>{order.address}</dd>
          </>
        )}
        <dt>Status</dt>
        <dd>{STATUS_LABELS[order.status] || order.status}</dd>
      </dl>

      <table className="bill-items">
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th>Price</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {billLines(order).map((l, i) => (
            <tr key={i}>
              <td>{l.name}</td>
              <td>{l.qty}</td>
              <td>{formatPrice(l.price)}</td>
              <td>{formatPrice(l.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="bill-totals">
        <dt>Subtotal</dt>
        <dd>{formatPrice(order.subtotal)}</dd>
        {delivery && (
          <>
            <dt>Delivery</dt>
            <dd>{delivery}</dd>
          </>
        )}
        <dt className="bill-grand">TOTAL</dt>
        <dd className="bill-grand">{formatPrice(order.total)}</dd>
      </dl>

      <p className="bill-pay">{paymentNote(order)}</p>
      {order.paymentRef && <p className="bill-ref">Payment ref: {order.paymentRef}</p>}
      {order.notes && <p className="bill-notes">Note: {order.notes}</p>}
      <footer className="bill-foot">
        Thank you for ordering from {RESTAURANT_NAME}!
        <br />
        WhatsApp +{CONTACT.whatsapp} · @{CONTACT.instagram}
      </footer>
    </div>
  );
}

// Preview of the bill with a Print button. Printing uses the browser's own
// print dialog, so it works with any printer or "Save as PDF".
export default function BillModal({ order, onClose }) {
  const printButton = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    printButton.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.classList.add('modal-open', 'printing-bill');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('modal-open', 'printing-bill');
      opener?.focus?.();
    };
  }, [onClose]);

  // Rendered straight into <body>, so printing can hide everything else
  return createPortal(
    <div className="modal-backdrop bill-portal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal bill-modal" role="dialog" aria-modal="true" aria-label={`Bill for order #${order.number}`}>
        <Bill order={order} />
        <div className="bill-actions no-print">
          <button ref={printButton} type="button" className="btn" onClick={() => window.print()}>
            🖨️ Print bill
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
