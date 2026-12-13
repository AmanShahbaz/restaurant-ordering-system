import { useEffect, useRef, useState } from 'react';
import { formatPrice } from '../utils/cart.js';
import DishImage from './DishImage.jsx';

const MAX_QTY = 20;

// Pop-up with a dish's full details, a quantity picker and "Add to cart".
// Closes with Escape, the ✕ button or a click outside the box.
export default function DishModal({ item, categoryName, canOrder, isGuest, onAdd, onClose }) {
  const [qty, setQty] = useState(1);
  const closeButton = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    closeButton.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.classList.add('modal-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('modal-open');
      opener?.focus?.(); // back to where the customer was
    };
  }, [onClose]);

  const setQuantity = (n) => setQty(Math.min(MAX_QTY, Math.max(1, Number.isInteger(n) ? n : 1)));

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal dish-modal" role="dialog" aria-modal="true" aria-labelledby="dish-modal-title">
        <button ref={closeButton} type="button" className="modal-close" onClick={onClose} aria-label="Close">
          ✕
        </button>
        <DishImage item={item} />
        <div className="modal-body">
          {categoryName && <span className="tag">{categoryName}</span>}
          <h2 id="dish-modal-title">{item.name}</h2>
          {item.description && <p className="muted">{item.description}</p>}
          <p className="modal-price">{formatPrice(item.price)}</p>

          {!item.available ? (
            <p className="error banner">Sorry, this dish is sold out right now.</p>
          ) : canOrder ? (
            <>
              <div className="modal-qty">
                <span id="qty-label">Quantity</span>
                <div className="qty" role="group" aria-labelledby="qty-label">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQuantity(qty - 1)} disabled={qty <= 1} aria-label="Decrease quantity">−</button>
                  <input
                    type="number"
                    min="1"
                    max={MAX_QTY}
                    value={qty}
                    onChange={(e) => setQuantity(parseInt(e.target.value, 10))}
                    aria-label="Quantity"
                  />
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQuantity(qty + 1)} disabled={qty >= MAX_QTY} aria-label="Increase quantity">+</button>
                </div>
              </div>
              <button type="button" className="btn btn-block" onClick={() => onAdd(qty)}>
                Add to cart · {formatPrice(item.price * qty)}
              </button>
            </>
          ) : isGuest ? (
            <a href="#/login" className="btn btn-block" onClick={onClose}>Log in to order</a>
          ) : (
            <p className="muted small">Ordering is for customer accounts.</p>
          )}
        </div>
      </div>
    </div>
  );
}
