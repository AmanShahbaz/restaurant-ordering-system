import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useRealtime } from '../hooks/useRealtime.js';
import { getConnectionStatus } from '../services/realtime.js';
import { api } from '../services/api.js';
import { navigate, useHashQuery } from '../hooks/useHashRoute.js';
import { RESTAURANT_NAME, USE_MOCK } from '../config.js';
import NavDropdown from './NavDropdown.jsx';

// Links shown to each role (the role's canAccess decides)
const MAIN_LINKS = [
  { path: '/orders', label: 'My orders' },
  { path: '/kitchen', label: 'Kitchen' },
  { path: '/admin/dashboard', label: 'Dashboard' },
];
const ADMIN_LINKS = [
  { path: '/admin/menu', label: 'Manage menu' },
  { path: '/admin/categories', label: 'Manage categories' },
  { path: '/admin/users', label: 'Users' },
  { path: '/admin/feedback', label: 'Feedback' },
];

// Categories come from the database and refresh when the menu changes
function useCategories() {
  const [categories, setCategories] = useState([]);
  const load = useCallback(() => api.getCategories().then(setCategories).catch(() => {}), []);
  useEffect(() => {
    load();
  }, [load]);
  useRealtime(['menu:updated'], load);
  return categories;
}

// The ☰ menu on small screens closes after moving to another page
function useMobileMenu() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener('hashchange', close);
    return () => window.removeEventListener('hashchange', close);
  }, []);
  return [open, setOpen];
}

// "All dishes" plus one link per category, marking the one being shown
function categoryLinks(categories, onMenu, activeCategory) {
  return [
    { href: '#/menu', label: 'All dishes', active: onMenu && !activeCategory },
    ...categories.map((c) => ({ href: `#/menu?category=${c.id}`, label: c.name, active: onMenu && activeCategory === c.id })),
  ];
}

const NavLink = ({ path, label, active }) => (
  <a href={`#${path}`} className={`nav-link ${active ? 'active' : ''}`}>
    {label}
  </a>
);

export default function Navbar({ path }) {
  const { user } = useAuth();
  const { count } = useCart();
  const categories = useCategories();
  const [menuOpen, setMenuOpen] = useMobileMenu();
  const activeCategory = useHashQuery('category');

  const can = (p) => Boolean(user?.canAccess(p));
  const onMenu = path === '/menu';
  const categoryItems = categoryLinks(categories, onMenu, activeCategory);
  const adminItems = ADMIN_LINKS.filter((l) => can(l.path)).map((l) => ({ href: `#${l.path}`, label: l.label, active: path === l.path }));

  return (
    <header className={`navbar ${menuOpen ? 'menu-open' : ''}`}>
      <a href="#/menu" className="brand">
        🌶️ {RESTAURANT_NAME}
      </a>

      <button
        type="button"
        className="nav-toggle"
        aria-expanded={menuOpen}
        aria-controls="main-nav"
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        <span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>
      </button>

      <nav id="main-nav" aria-label="Main">
        <NavLink path="/menu" label="Menu" active={onMenu && !activeCategory} />
        <NavDropdown label="Categories" items={categoryItems} active={onMenu && Boolean(activeCategory)} />
        {MAIN_LINKS.filter((l) => can(l.path)).map((l) => (
          <NavLink key={l.path} path={l.path} label={l.label} active={path === l.path} />
        ))}
        {adminItems.length > 0 && <NavDropdown label="Admin" items={adminItems} active={adminItems.some((i) => i.active)} />}
        {can('/cart') && (
          <a href="#/cart" className={`nav-link cart-link ${path === '/cart' ? 'active' : ''}`}>
            🛒 Cart {count > 0 && <span className="badge">{count}</span>}
          </a>
        )}
      </nav>

      <AccountArea />
    </header>
  );
}

// Right-hand side: live connection, who is logged in, log in / out
function AccountArea() {
  const { user, logout } = useAuth();
  const [live, setLive] = useState(getConnectionStatus());
  useRealtime(['connection:status'], (e) => setLive(e.payload));

  if (!user) {
    return (
      <div className="nav-right">
        <a href="#/login" className="btn btn-ghost btn-sm">Log in</a>
        <a href="#/register" className="btn btn-sm">Sign up</a>
      </div>
    );
  }
  return (
    <div className="nav-right">
      <span className={`live ${live === 'open' ? 'on' : 'off'}`} title={USE_MOCK ? 'Mock mode: syncing between tabs' : 'WebSocket connection'}>
        ● {live === 'open' ? 'Live' : 'Offline'}
      </span>
      <span className="who">
        {user.name} <small>({user.roleLabel})</small>
      </span>
      <button
        className="btn btn-ghost btn-sm"
        onClick={() => {
          logout();
          navigate('/login');
        }}
      >
        Log out
      </button>
    </div>
  );
}
