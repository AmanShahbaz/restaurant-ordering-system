import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useRealtime } from '../hooks/useRealtime.js';
import { formatPrice } from '../utils/cart.js';
import { ORDER_FLOW, STATUS_LABELS, canCancel, isActive, progressPercent } from '../utils/orderStatus.js';
import StatusBadge from '../components/StatusBadge.jsx';
import BillModal from '../components/BillModal.jsx';
import PaymentTag from '../components/PaymentTag.jsx';

export default function MyOrders() {
  const { user } = useAuth();
  const notify = useToast();
  const [billId, setBillId] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setOrders(await api.getMyOrders());
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // After (re)connecting, fetch anything that was missed while offline
  useRealtime(['connection:status'], (e) => e.payload === 'open' && load());

  // Live updates: the kitchen changes a status -> the customer sees it instantly
  useRealtime(['order:updated'], ({ payload }) => {
    if (payload.customerId !== user.id) return;
    setOrders((prev) => prev.map((o) => (o.id === payload.id ? payload : o)));
    if (payload.status === 'ready') {
      notify(`Order #${payload.number} is ready${payload.orderType === 'pickup' ? ' for pickup' : ' and on its way'}!`, 'success');
    } else {
      notify(`Order #${payload.number}: ${STATUS_LABELS[payload.status]}`);
    }
  });

  async function cancel(order) {
    if (!window.confirm(`Cancel order #${order.number}?`)) return;
    try {
      const updated = await api.cancelOrder(order.id);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  // The bill always shows the latest version of the order
  const billOrder = orders.find((o) => o.id === billId);
  const closeBill = useCallback(() => setBillId(null), []);

  const active = orders.filter((o) => isActive(o.status));
  const past = orders.filter((o) => !isActive(o.status));

  return (
    <section>
      <h1>My orders</h1>
      {loading && <p className="muted">Loading…</p>}
      {error && <p className="error banner">{error}</p>}
      {!loading && orders.length === 0 && (
        <div className="card empty">
          <p className="muted">You haven’t ordered anything yet.</p>
          <a href="#/menu" className="btn">Order now</a>
        </div>
      )}

      {active.length > 0 && <h2>In progress</h2>}
      {active.map((o) => (
        <article key={o.id} className="card order">
          <header className="order-head">
            <strong>Order #{o.number}</strong>
            <StatusBadge status={o.status} />
          </header>
          <div className="progress" aria-label={`Progress ${progressPercent(o.status)}%`}>
            <div className="progress-bar" style={{ width: `${progressPercent(o.status)}%` }} />
          </div>
          <ol className="steps">
            {ORDER_FLOW.map((s) => (
              <li key={s} className={ORDER_FLOW.indexOf(s) <= ORDER_FLOW.indexOf(o.status) ? 'done' : ''}>
                {STATUS_LABELS[s]}
              </li>
            ))}
          </ol>
          <OrderSummary order={o} />
          <div className="order-actions">
            <BillButton onClick={() => setBillId(o.id)} />
            {canCancel(o.status) && (
              <button className="btn btn-ghost btn-sm danger" onClick={() => cancel(o)}>
                Cancel order
              </button>
            )}
          </div>
        </article>
      ))}

      {past.length > 0 && <h2>Past orders</h2>}
      {past.map((o) => (
        <article key={o.id} className="card order past">
          <header className="order-head">
            <strong>Order #{o.number}</strong>
            <StatusBadge status={o.status} />
          </header>
          <OrderSummary order={o} />
          <div className="order-actions">
            <BillButton onClick={() => setBillId(o.id)} />
          </div>
        </article>
      ))}

      {billOrder && <BillModal order={billOrder} onClose={closeBill} />}
    </section>
  );
}

function BillButton({ onClick }) {
  return (
    <button className="btn btn-ghost btn-sm bill-btn" onClick={onClick}>
      🧾 Print bill
    </button>
  );
}

function OrderSummary({ order }) {
  return (
    <div className="order-summary">
      <ul>
        {order.items.map((i) => (
          <li key={i.menuItemId}>
            {i.qty} × {i.name}
          </li>
        ))}
      </ul>
      <p className="muted small">
        {order.orderType === 'delivery' ? `Delivery to ${order.address}` : 'Pickup'} ·{' '}
        {new Date(order.createdAt).toLocaleString()} · <strong>{formatPrice(order.total)}</strong>
      </p>
      <PaymentTag order={order} />
    </div>
  );
}
