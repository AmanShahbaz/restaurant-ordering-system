import { formatPrice } from '../utils/cart.js';
import DishImage from './DishImage.jsx';

// One dish on the menu. Clicking the card (or its name) opens the details;
// the Add / Log in buttons keep their own action.
export default function DishCard({ item, canOrder, isGuest, onOpen, onAdd }) {
  return (
    <article
      className={`card dish clickable ${item.available ? '' : 'unavailable'}`}
      onClick={(e) => !e.target.closest('a, button') && onOpen()}
    >
      <DishImage item={item} />
      <h3>
        <button type="button" className="dish-title" onClick={onOpen}>
          {item.name}
        </button>
      </h3>
      <p className="muted">{item.description}</p>
      <div className="dish-footer">
        <strong>{formatPrice(item.price)}</strong>
        <DishAction item={item} canOrder={canOrder} isGuest={isGuest} onAdd={onAdd} />
      </div>
    </article>
  );
}

function DishAction({ item, canOrder, isGuest, onAdd }) {
  if (!item.available) return <span className="tag">Sold out</span>;
  if (canOrder) {
    return (
      <button className="btn btn-sm" onClick={onAdd} aria-label={`Add ${item.name} to cart`}>
        Add +
      </button>
    );
  }
  if (isGuest) return <a href="#/login" className="btn btn-ghost btn-sm">Log in to order</a>;
  return null;
}
