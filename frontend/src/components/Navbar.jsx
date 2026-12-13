import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useRealtime } from '../hooks/useRealtime.js';
import { getConnectionStatus } from '../services/realtime.js';
import { navigate } from '../hooks/useHashRoute.js';
import { RESTAURANT_NAME, USE_MOCK } from '../config.js';

const LINKS = [
  { path: '/menu', label: 'Menu' },
  { path: '/orders', label: 'My orders' },
  { path: '/kitchen', label: 'Kitchen' },
  { path: '/admin/menu', label: 'Manage menu' },
  { path: '/admin/categories', label: 'Categories' },
  { path: '/admin/users', label: 'Users' },
  { path: '/admin/feedback', label: 'Feedback' },
];

export default function Navbar({ path }) {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const [live, setLive] = useState(getConnectionStatus());
  useRealtime(['connection:status'], (e) => setLive(e.payload));

  const links = LINKS.filter((l) => (user ? user.canAccess(l.path) : l.path === '/menu'));

  return (
    <header className="navbar">
      <a href="#/menu" className="brand">
        🌶️ {RESTAURANT_NAME}
      </a>
      <nav>
        {links.map((l) => (
          <a key={l.path} href={`#${l.path}`} className={path === l.path ? 'active' : ''}>
            {l.label}
          </a>
        ))}
        {user?.canAccess('/cart') && (
          <a href="#/cart" className={`cart-link ${path === '/cart' ? 'active' : ''}`}>
            🛒 Cart {count > 0 && <span className="badge">{count}</span>}
          </a>
        )}
      </nav>
      <div className="nav-right">
        {user && (
          <span className={`live ${live === 'open' ? 'on' : 'off'}`} title={USE_MOCK ? 'Mock mode: syncing between tabs' : 'WebSocket connection'}>
            ● {live === 'open' ? 'Live' : 'Offline'}
          </span>
        )}
        {user ? (
          <>
            <span className="who">
              {user.name} <small>({user.roleLabel})</small>
            </span>
            <button
              className="btn btn-ghost"
              onClick={() => {
                logout();
                navigate('/login');
              }}
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <a href="#/login" className="btn btn-ghost">Log in</a>
            <a href="#/register" className="btn">Sign up</a>
          </>
        )}
      </div>
    </header>
  );
}
