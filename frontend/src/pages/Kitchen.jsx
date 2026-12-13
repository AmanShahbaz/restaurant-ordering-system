import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useRealtime } from '../hooks/useRealtime.js';
import { canCancel, nextStatus, STATUS_LABELS } from '../utils/orderStatus.js';
import BillModal from '../components/BillModal.jsx';
import { formatPrice } from '../utils/cart.js';
import { paymentMethodLabel } from '../utils/payment.js';

// Kitchen display board: one column per status. New orders appear live.
const COLUMNS = ['placed', 'preparing', 'ready'];
const ACTION_LABELS = { placed: 'Start preparing', preparing: 'Mark ready', ready: 'Complete' };

export default function Kitchen() {
  const notify = useToast();
  const [orders, setOrders] = useState([]);
  const [fresh, setFresh] = useState(new Set());
  const [error, setError] = useState('');
  const [billId, setBillId] = useState(null);
  const closeBill = useCallback(() => setBillId(null), []);

  const load = useCallback(async () => {
    try {
      setOrders(await api.getAllOrders());
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // After (re)connecting, fetch anything that was missed while offline
  useRealtime(['connection:status'], (e) => e.payload === 'open' && load());

  useRealtime(['order:created', 'order:updated'], ({ type, payload }) => {
    setOrders((prev) => {
      const exists = prev.some((o) => o.id === payload.id);
      return exists ? prev.map((o) => (o.id === payload.id ? payload : o)) : [...prev, payload];
    });
    if (type === 'order:created') {
      notify(`New order #${payload.number} from ${payload.customerName}`, 'success');
      setFresh((s) => new Set(s).add(payload.id));
      setTimeout(() => setFresh((s) => { const n = new Set(s); n.delete(payload.id); return n; }), 5000);
    }
    if (type === 'order:updated' && payload.status === 'cancelled') {
      notify(`Order #${payload.number} was cancelled`, 'error');
    }
  });

  function reject(order) {
    if (window.confirm(`Reject order #${order.number}?`)) changeStatus(order, 'cancelled');
  }

  async function changeStatus(order, status) {
    try {
      const updated = await api.updateOrderStatus(order.id, status);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  const today = new Date().toDateString();
  const completedToday = orders.filter((o) => o.status === 'completed' && new Date(o.updatedAt).toDateString() === today).length;

  return (
    <section>
      <div className="page-head">
        <h1>Kitchen board</h1>
        <span className="muted">Completed today: {completedToday}</span>
      </div>
      {error && <p className="error banner">{error}</p>}

      <div className="board">
        {COLUMNS.map((status) => {
          const list = orders.filter((o) => o.status === status);
          return (
            <div key={status} className={`column column-${status}`}>
              <h2>
                {STATUS_LABELS[status]} <span className="count">{list.length}</span>
              </h2>
              {list.length === 0 && <p className="muted small">Nothing here</p>}
              {list.map((o) => (
                <article key={o.id} className={`card ticket ${fresh.has(o.id) ? 'fresh' : ''}`}>
                  <header className="order-head">
                    <strong>#{o.number}</strong>
                    <span className="tag">{o.orderType === 'delivery' ? '🛵 Delivery' : '🏃 Pickup'}</span>
                  </header>
                  <p className="small">
                    {o.customerName} · {new Date(o.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  {o.orderType === 'delivery' && <p className="small">📍 {o.address}</p>}
                  <p className="small">📞 {o.phone}</p>
                  <ul>
                    {o.items.map((i) => (
                      <li key={i.menuItemId}>
                        <strong>{i.qty}×</strong> {i.name}
                      </li>
                    ))}
                  </ul>
                  {o.notes && <p className="note">📝 {o.notes}</p>}
                  <p className={`ticket-pay ${o.paymentStatus === 'paid' ? 'paid' : 'unpaid'}`}>
                    {o.paymentStatus === 'paid'
                      ? `✅ Paid · ${paymentMethodLabel(o)}`
                      : `💵 Collect ${formatPrice(o.total)} · ${paymentMethodLabel(o)}`}
                  </p>
                  <button className="btn btn-block btn-sm" onClick={() => changeStatus(o, nextStatus(o.status))}>
                    {ACTION_LABELS[status]}
                  </button>
                  <div className="ticket-links">
                    <button className="link small" onClick={() => setBillId(o.id)}>
                      🧾 Print bill
                    </button>
                    {canCancel(o.status) && (
                      <button className="link danger small" onClick={() => reject(o)}>
                        Reject order
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          );
        })}
      </div>
      {billId && orders.some((o) => o.id === billId) && <BillModal order={orders.find((o) => o.id === billId)} onClose={closeBill} />}
    </section>
  );
}
