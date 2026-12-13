import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useRealtime } from '../hooks/useRealtime.js';
import { navigate } from '../hooks/useHashRoute.js';
import { formatPrice, subtotal, deliveryFee, orderTotal, syncWithMenu, amountToFreeDelivery } from '../utils/cart.js';
import { validateCheckout, hasErrors } from '../utils/validation.js';
import FormField from '../components/FormField.jsx';
import PaymentChoice from '../components/PaymentChoice.jsx';
import { isPrepaid } from '../utils/payment.js';

export default function Cart() {
  const { items: savedItems, setQty, remove, clear } = useCart();
  const [menu, setMenu] = useState(null);
  const notify = useToast();
  const [form, setForm] = useState({ orderType: 'pickup', address: '', phone: '', notes: '', paymentMethod: 'cash' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const loadMenu = useCallback(async () => {
    try {
      setMenu(await api.getMenu());
    } catch (err) {
      setErrors({ form: err.message });
    }
  }, []);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);
  useRealtime(['menu:updated'], loadMenu);

  const items = menu ? syncWithMenu(savedItems, menu) : savedItems;
  const hasUnavailable = items.some((i) => i.available === false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function placeOrder(e) {
    e.preventDefault();
    const found = validateCheckout(form);
    setErrors(found);
    if (hasErrors(found)) return;

    setBusy(true);
    try {
      const order = await api.createOrder({
        ...form,
        items: items.map(({ menuItemId, qty }) => ({ menuItemId, qty })),
      });
      clear();
      notify(placedMessage(order), 'success');
      navigate('/orders');
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  }

  if (items.length === 0) {
    return (
      <section className="card empty">
        <h1>Your cart is empty</h1>
        <p className="muted">Browse the menu and add something tasty.</p>
        <a href="#/menu" className="btn">See the menu</a>
      </section>
    );
  }

  return (
    <section className="two-col">
      <div className="card">
        <h1>Your cart</h1>
        <table className="table">
          <thead>
            <tr>
              <th>Dish</th>
              <th>Price</th>
              <th>Qty</th>
              <th>Total</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.menuItemId}>
                <td>
                  {i.name} {i.available === false && <span className="tag">Sold out</span>}
                </td>
                <td>{formatPrice(i.price)}</td>
                <td>
                  <div className="qty">
                    <button className="btn btn-ghost btn-sm" onClick={() => setQty(i.menuItemId, i.qty - 1)} aria-label={`Decrease ${i.name}`}>−</button>
                    <span>{i.qty}</span>
                    <button className="btn btn-ghost btn-sm" onClick={() => setQty(i.menuItemId, i.qty + 1)} aria-label={`Increase ${i.name}`}>+</button>
                  </div>
                </td>
                <td>{formatPrice(i.price * i.qty)}</td>
                <td>
                  <button className="link danger" onClick={() => remove(i.menuItemId)}>Remove</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form className="card" onSubmit={placeOrder} noValidate>
        <h2>Checkout</h2>
        {errors.form && <p className="error banner">{errors.form}</p>}

        <div className="radio-group" role="radiogroup" aria-label="Order type">
          {['pickup', 'delivery'].map((type) => (
            <label key={type} className={`radio ${form.orderType === type ? 'checked' : ''}`}>
              <input type="radio" name="orderType" value={type} checked={form.orderType === type} onChange={update} />
              {type === 'pickup' ? '🏃 Pickup' : '🛵 Delivery'}
            </label>
          ))}
        </div>

        {form.orderType === 'delivery' && (
          <FormField label="Delivery address" name="address" value={form.address} onChange={update} error={errors.address} />
        )}
        <FormField label="Phone number" name="phone" type="tel" value={form.phone} onChange={update} error={errors.phone} placeholder="03XX XXXXXXX" />
        <FormField label="Notes for the kitchen (optional)" as="textarea" name="notes" rows={2} value={form.notes} onChange={update} />

        <dl className="totals">
          <dt>Subtotal</dt>
          <dd>{formatPrice(subtotal(items))}</dd>
          <dt>Delivery</dt>
          <dd>{formatPrice(deliveryFee(items, form.orderType))}</dd>
          <dt className="grand">Total</dt>
          <dd className="grand">{formatPrice(orderTotal(items, form.orderType))}</dd>
        </dl>
        {form.orderType === 'delivery' &&
          (amountToFreeDelivery(items) > 0 ? (
            <p className="free-hint">Add {formatPrice(amountToFreeDelivery(items))} more for free delivery 🛵</p>
          ) : (
            <p className="free-hint done">🎉 You get free delivery!</p>
          ))}
        <PaymentChoice
          value={form.paymentMethod}
          orderType={form.orderType}
          total={orderTotal(items, form.orderType)}
          error={errors.paymentMethod}
          onChange={(paymentMethod) => setForm({ ...form, paymentMethod })}
        />
        {hasUnavailable && <p className="error small">Remove the sold out dishes to continue.</p>}
        <button className="btn btn-block" disabled={busy || hasUnavailable}>
          {submitLabel(busy, form.paymentMethod, orderTotal(items, form.orderType))}
        </button>
      </form>
    </section>
  );
}

function submitLabel(busy, paymentMethod, total) {
  if (busy) return isPrepaid(paymentMethod) ? 'Processing payment…' : 'Placing order…';
  return isPrepaid(paymentMethod) ? `Pay ${formatPrice(total)} & place order` : 'Place order';
}

function placedMessage(order) {
  return order.paymentStatus === 'paid'
    ? `Order #${order.number} placed and paid (${order.paymentRef})`
    : `Order #${order.number} placed!`;
}
