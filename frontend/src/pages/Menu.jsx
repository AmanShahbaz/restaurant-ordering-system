import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useRealtime } from '../hooks/useRealtime.js';
import { navigate, useHashQuery } from '../hooks/useHashRoute.js';
import { RESTAURANT_NAME } from '../config.js';
import DishCard from '../components/DishCard.jsx';
import { categoryPath, filterDishes } from '../utils/menu.js';
import DishModal from '../components/DishModal.jsx';

// Categories and dishes from the API, refreshed live when the menu changes
function useMenuData() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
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

  return { categories, items, loading, error };
}

// Choosing a category (from the navbar or a link) scrolls smoothly to the
// dishes. An unknown category id just shows all dishes, without scrolling.
function useScrollOnCategoryChange(ref, activeCategory) {
  const previous = useRef(activeCategory);
  useEffect(() => {
    if (previous.current === activeCategory) return;
    previous.current = activeCategory;
    const el = ref.current;
    if (!el || (activeCategory === 'all' && el.getBoundingClientRect().top >= 0)) return;
    if (Math.abs(el.getBoundingClientRect().top - 70) < 20) return; // already there
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [ref, activeCategory]);
}

export default function Menu() {
  const { user } = useAuth();
  const { add } = useCart();
  const notify = useToast();
  const { categories, items, loading, error } = useMenuData();
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState(null);
  const toolbar = useRef(null);

  // The chosen category lives in the address (#/menu?category=…), so the
  // navbar's Categories menu, the chips and the back button all agree
  const requested = useHashQuery('category');
  const activeCategory = categories.some((c) => c.id === requested) ? requested : 'all';
  useScrollOnCategoryChange(toolbar, activeCategory);

  const chooseCategory = (id) => navigate(categoryPath(id));
  const categoryName = (id) => categories.find((c) => c.id === id)?.name || '';

  const canOrder = Boolean(user?.canAccess('/cart'));
  const term = search.trim();
  const visible = filterDishes(items, activeCategory, search);
  const openItem = items.find((i) => i.id === openId);
  const closeModal = useCallback(() => setOpenId(null), []);

  function handleAdd(item, qty = 1) {
    add(item, qty);
    notify(`${qty > 1 ? `${qty} × ` : ''}${item.name} added to cart`, 'success');
  }

  return (
    <section>
      <div className="hero">
        <h1>{RESTAURANT_NAME}</h1>
        <p>Order online for pickup or delivery – track your order live.</p>
      </div>

      <div className="toolbar" ref={toolbar}>
        <CategoryChips categories={categories} active={activeCategory} onChoose={chooseCategory} />
        <input className="search" type="search" placeholder="Search dishes…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search dishes" />
      </div>

      {!loading && <MenuHeading title={categoryName(activeCategory) || 'All dishes'} count={visible.length} search={term} />}
      {loading && <p className="muted">Loading menu…</p>}
      {error && <p className="error banner">{error}</p>}
      {!loading && visible.length === 0 && <p className="muted">No dishes match your search.</p>}

      {/* The key restarts the fade-in each time the category changes */}
      <div className="grid fade-in" key={activeCategory}>
        {visible.map((item) => (
          <DishCard
            key={item.id}
            item={item}
            canOrder={canOrder}
            isGuest={!user}
            onOpen={() => setOpenId(item.id)}
            onAdd={() => handleAdd(item)}
          />
        ))}
      </div>

      {openItem && (
        <DishModal
          item={openItem}
          categoryName={categoryName(openItem.categoryId)}
          canOrder={canOrder}
          isGuest={!user}
          onClose={closeModal}
          onAdd={(qty) => {
            handleAdd(openItem, qty);
            closeModal();
          }}
        />
      )}
    </section>
  );
}

function CategoryChips({ categories, active, onChoose }) {
  const chip = (id, label) => (
    <button key={id} role="tab" aria-selected={active === id} className={`chip ${active === id ? 'active' : ''}`} onClick={() => onChoose(id)}>
      {label}
    </button>
  );
  return (
    <div className="chips" role="tablist" aria-label="Categories">
      {chip('all', 'All')}
      {categories.map((c) => chip(c.id, c.name))}
    </div>
  );
}

function MenuHeading({ title, count, search }) {
  return (
    <p className="menu-heading">
      <strong>{title}</strong>
      <span className="muted">
        {' '}· {count} {count === 1 ? 'dish' : 'dishes'}
        {search && ` matching “${search}”`}
      </span>
    </p>
  );
}
