import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useRealtime } from '../hooks/useRealtime.js';
import { formatPrice } from '../utils/cart.js';
import { RESTAURANT_NAME } from '../config.js';
import DishImage from '../components/DishImage.jsx';

export default function Menu() {
  const { user } = useAuth();
  const { add } = useCart();
  const notify = useToast();
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [cats, menu] = await Promise.all([api.getCategories(), api.getMenu()]);
      setCategories(cats);
      setItems(menu);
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

  // When an admin changes the menu, every open menu page refreshes live
  useRealtime(['menu:updated'], load);

  // After (re)connecting, fetch anything that was missed while offline
  useRealtime(['connection:status'], (e) => e.payload === 'open' && load());

  const canOrder = user?.canAccess('/cart');
  const term = search.trim().toLowerCase();
  const visible = items.filter(
    (i) =>
      (activeCategory === 'all' || i.categoryId === activeCategory) &&
      (!term || i.name.toLowerCase().includes(term) || i.description.toLowerCase().includes(term))
  );

  function handleAdd(item) {
    add(item);
    notify(`${item.name} added to cart`, 'success');
  }

  return (
    <section>
      <div className="hero">
        <h1>{RESTAURANT_NAME}</h1>
        <p>Order online for pickup or delivery – track your order live.</p>
      </div>

      <div className="toolbar">
        <div className="chips">
          <button className={`chip ${activeCategory === 'all' ? 'active' : ''}`} onClick={() => setActiveCategory('all')}>
            All
          </button>
          {categories.map((c) => (
            <button key={c.id} className={`chip ${activeCategory === c.id ? 'active' : ''}`} onClick={() => setActiveCategory(c.id)}>
              {c.name}
            </button>
          ))}
        </div>
        <input className="search" type="search" placeholder="Search dishes…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search dishes" />
      </div>

      {loading && <p className="muted">Loading menu…</p>}
      {error && <p className="error banner">{error}</p>}
      {!loading && visible.length === 0 && <p className="muted">No dishes match your search.</p>}

      <div className="grid">
        {visible.map((item) => (
          <article key={item.id} className={`card dish ${item.available ? '' : 'unavailable'}`}>
            <DishImage item={item} />
            <h3>{item.name}</h3>
            <p className="muted">{item.description}</p>
            <div className="dish-footer">
              <strong>{formatPrice(item.price)}</strong>
              {!item.available ? (
                <span className="tag">Sold out</span>
              ) : canOrder ? (
                <button className="btn btn-sm" onClick={() => handleAdd(item)}>
                  Add +
                </button>
              ) : !user ? (
                <a href="#/login" className="btn btn-ghost btn-sm">Log in to order</a>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
