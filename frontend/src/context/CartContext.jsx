import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import * as cart from '../utils/cart.js';

const CartContext = createContext(null);

// Each customer gets their own saved cart in localStorage.
const keyFor = (user) => `cart-${user ? user.id : 'guest'}`;

function loadCart(user) {
  try {
    return JSON.parse(localStorage.getItem(keyFor(user))) || [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState(() => loadCart(user));
  const [owner, setOwner] = useState(user);

  // When a different user logs in, load their cart instead
  if (owner !== user) {
    setOwner(user);
    setItems(loadCart(user));
  }

  useEffect(() => {
    localStorage.setItem(keyFor(owner), JSON.stringify(items));
  }, [items, owner]);

  const value = {
    items,
    count: cart.itemCount(items),
    add: (menuItem, qty = 1) => setItems((prev) => cart.addItem(prev, menuItem, qty)),
    setQty: (id, qty) => setItems((prev) => cart.updateQuantity(prev, id, qty)),
    remove: (id) => setItems((prev) => cart.removeItem(prev, id)),
    clear: () => setItems([]),
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  return useContext(CartContext);
}
