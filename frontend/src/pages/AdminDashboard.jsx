import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useRealtime } from '../hooks/useRealtime.js';
import { formatPrice } from '../utils/cart.js';
import { STATUS_LABELS } from '../utils/orderStatus.js';
import { dayLabel, monthLabel } from '../utils/chart.js';
import BarChart from '../components/BarChart.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import BillModal from '../components/BillModal.jsx';
import PaymentTag from '../components/PaymentTag.jsx';
import { paymentMethodLabel } from '../utils/payment.js';

const PAGE_SIZE = 10;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const itemsText = (order) => order.items.map((i) => `${i.qty}× ${i.name}`).join(', ');
const dateTime = (iso) => new Date(iso).toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

// Admin sales dashboard. Every figure comes from the server (GET /api/stats/sales
// and GET /api/orders), which calculates it from the orders in MongoDB.
export default function AdminDashboard() {
  const notify = useToast();
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);

  const load = useCallback(async () => {
    try {
      const [s, all] = await Promise.all([api.getSalesStats(), api.getAllOrders()]);
      setStats(s);
      setOrders([...all].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setUpdatedAt(new Date());
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // New or changed orders update the dashboard live. Several events close
  // together (e.g. a busy kitchen) cause only one reload.
  const timer = useRef(null);
  useRealtime(['order:created', 'order:updated'], ({ type, payload }) => {
    if (type === 'order:created') notify(`New order #${payload.number}: ${formatPrice(payload.total)}`, 'success');
    clearTimeout(timer.current);
    timer.current = setTimeout(load, 400);
  });
  useRealtime(['connection:status'], (e) => e.payload === 'open' && load());
  useEffect(() => () => clearTimeout(timer.current), []);

  if (error && !stats) return <p className="error banner">{error}</p>;
  if (!stats) return <p className="muted">Loading the dashboard…</p>;

  const daily = stats.daily.map((d) => ({ ...d, label: dayLabel(d.key), value: d.revenue, detail: plural(d.orders, 'order') }));
  const monthly = stats.monthly.map((m) => ({ ...m, label: monthLabel(m.key), value: m.revenue, detail: plural(m.orders, 'order') }));

  return (
    <section className="dashboard">
      <div className="page-head">
        <div>
          <h1>Sales dashboard</h1>
          <p className="muted small">
            Live from the database · days in {stats.timeZone} time
            {updatedAt && ` · updated ${updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`}
          </p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={load}>↻ Refresh</button>
      </div>
      {error && <p className="error banner">{error}</p>}

      <div className="stat-grid">
        <StatTile label="Today's sales" value={formatPrice(stats.today.revenue)} note={`${plural(stats.today.orders, 'order')} today`} />
        <StatTile label="This month" value={formatPrice(stats.month.revenue)} note={`${plural(stats.month.orders, 'order')} this month`} />
        <StatTile label="Total orders" value={stats.totalOrders.toLocaleString('en-US')} note={`${stats.cancelledOrders} cancelled · ${formatPrice(stats.totalRevenue)} sales in total`} />
        <StatTile label="Average order" value={formatPrice(stats.averageOrderValue)} note="excluding cancelled orders" />
      </div>

      <div className="dash-row">
        <div className="card">
          <h2>Daily sales</h2>
          <p className="muted small">Revenue per day, last 14 days (Rs)</p>
          <BarChart data={daily} title="Daily sales, last 14 days" formatValue={formatPrice} />
        </div>
        <div className="card">
          <h2>Monthly sales</h2>
          <p className="muted small">Revenue per month, last 12 months (Rs)</p>
          <BarChart data={monthly} title="Monthly sales, last 12 months" formatValue={formatPrice} />
        </div>
      </div>

      <div className="dash-row">
        <TopItems items={stats.topItems} />
        <PaymentMethods rows={stats.paymentMethods || []} />
      </div>

      <div className="dash-row single">
        <div className="card">
          <h2>Recent orders</h2>
          {stats.recentOrders.length === 0 && <p className="muted">No orders yet.</p>}
          <ul className="recent-orders">
            {stats.recentOrders.map((o) => (
              <li key={o.id}>
                <div>
                  <strong>#{o.number}</strong> {o.customerName}
                  <div className="muted small">{itemsText(o)}</div>
                </div>
                <div className="recent-right">
                  <strong>{formatPrice(o.total)}</strong>
                  <StatusBadge status={o.status} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <OrderHistory orders={orders} />
    </section>
  );
}

function StatTile({ label, value, note }) {
  return (
    <div className="card stat-tile">
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      <span className="muted small">{note}</span>
    </div>
  );
}

function PaymentMethods({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.revenue));
  return (
    <div className="card">
      <h2>Sales by payment method</h2>
      <p className="muted small">Revenue and orders, all time (cancelled orders excluded)</p>
      <ul className="bar-list">
        {rows.map((r) => (
          <li key={r.method}>
            <div className="top-item-head">
              <span>{paymentMethodLabel({ paymentMethod: r.method, orderType: 'delivery' })}</span>
              <span className="muted small">
                <strong className="top-qty">{formatPrice(r.revenue)}</strong> · {plural(r.orders, 'order')}
              </span>
            </div>
            <div className="hbar-track" aria-hidden="true">
              <div className="hbar" style={{ width: `${(r.revenue / max) * 100}%`, minWidth: r.revenue ? 6 : 0 }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TopItems({ items }) {
  const max = Math.max(1, ...items.map((i) => i.quantity));
  return (
    <div className="card">
      <h2>Most selling items</h2>
      <p className="muted small">By quantity sold, all time (cancelled orders excluded)</p>
      {items.length === 0 && <p className="muted">No sales yet.</p>}
      <ol className="top-items">
        {items.map((item, i) => (
          <li key={item.menuItemId}>
            <div className="top-item-head">
              <span>
                <span className="rank">{i + 1}</span> {item.name}
              </span>
              <span className="muted small">
                <strong className="top-qty">{item.quantity} sold</strong> · {formatPrice(item.revenue)}
              </span>
            </div>
            <div className="hbar-track" aria-hidden="true">
              <div className="hbar" style={{ width: `${(item.quantity / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function OrderHistory({ orders }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [billId, setBillId] = useState(null);
  const closeBill = useCallback(() => setBillId(null), []);
  const billOrder = orders.find((o) => o.id === billId);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase().replace(/^#/, '');
    return orders.filter(
      (o) =>
        (status === 'all' || o.status === status) &&
        (!term ||
          String(o.number).includes(term) ||
          o.customerName.toLowerCase().includes(term) ||
          o.items.some((i) => i.name.toLowerCase().includes(term)))
    );
  }, [orders, search, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const shown = filtered.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE);
  const change = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  return (
    <div className="card order-history">
      <div className="page-head">
        <h2>Order history</h2>
        <span className="muted small">{plural(filtered.length, 'order')}</span>
      </div>
      <div className="history-filters">
        <input type="search" placeholder="Search order #, customer or dish…" value={search} onChange={change(setSearch)} aria-label="Search orders" />
        <select value={status} onChange={change(setStatus)} aria-label="Filter by status">
          <option value="all">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Total</th>
              <th>Date</th>
              <th>Payment</th>
              <th>Status</th>
              <th><span className="sr-only">Bill</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((o) => (
              <tr key={o.id}>
                <td><strong>#{o.number}</strong></td>
                <td>{o.customerName}</td>
                <td className="small">{itemsText(o)}</td>
                <td>{formatPrice(o.total)}</td>
                <td className="small">{dateTime(o.createdAt)}</td>
                <td><PaymentTag order={o} /></td>
                <td><StatusBadge status={o.status} /></td>
                <td>
                  <button className="link small bill-btn" onClick={() => setBillId(o.id)} aria-label={`Print bill for order #${o.number}`}>
                    🧾 Bill
                  </button>
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={8} className="muted">No orders match.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {billOrder && <BillModal order={billOrder} onClose={closeBill} />}
      {pages > 1 && (
        <div className="pager">
          <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Newer</button>
          <span className="muted small">Page {Math.min(page, pages)} of {pages}</span>
          <button className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Older →</button>
        </div>
      )}
    </div>
  );
}
