import { formatPrice } from '../utils/cart.js';
import { isPrepaid, paymentOptions } from '../utils/payment.js';

// Checkout: choose how to pay. Online and card payments are a clearly
// labelled demo – no card details are asked for and no money is taken.
export default function PaymentChoice({ value, orderType, total, error, onChange }) {
  return (
    <fieldset className="payment-choice">
      <legend>Payment method</legend>
      <div className="payment-options">
        {paymentOptions(orderType).map((o) => (
          <label key={o.id} className={`payment-option ${value === o.id ? 'checked' : ''}`}>
            <input type="radio" name="paymentMethod" value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} />
            <span className="payment-icon" aria-hidden="true">{o.icon}</span>
            <span>
              <strong>{o.label}</strong>
              <small>{o.hint}</small>
            </span>
          </label>
        ))}
      </div>
      {error && <small className="error">{error}</small>}
      {isPrepaid(value) && (
        <p className="demo-payment" role="note">
          <strong>Demo payment:</strong> this project is not connected to a real payment provider. No card details are
          needed and no money is taken – {formatPrice(total)} is recorded as paid with a demo reference.
        </p>
      )}
    </fieldset>
  );
}
