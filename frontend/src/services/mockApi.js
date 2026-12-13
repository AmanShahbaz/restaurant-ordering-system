// Mock implementation of the REST API. It has exactly the same methods as
// httpApi.js, so pages don't know (or care) which one they are using.
// It also publishes the same real-time events the WebSocket server will send.
import { loadDb, saveDb, newId } from './mockDb.js';
import { getToken } from './session.js';
import { publishLocal } from './realtime.js';
import { isValidTransition } from '../utils/orderStatus.js';
import { deliveryFee } from '../utils/cart.js';
import { salesStatsFrom } from './mockStats.js';
import { isPrepaid } from '../utils/payment.js';

// Same rule as the server: collected on completion, refunded if a paid order is cancelled
const paymentAfter = (payment, status) =>
  status === 'completed' && payment === 'unpaid' ? 'paid' : status === 'cancelled' && payment === 'paid' ? 'refunded' : payment;

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));
const publicUser = ({ password: _password, ...rest }) => rest;

function currentUser(db) {
  const token = getToken();
  const id = token && token.startsWith('mock-token-') ? token.slice(11) : null;
  const user = db.users.find((u) => u.id === id);
  if (!user) throw new Error('Please log in again');
  return user;
}

function requireRole(db, ...roles) {
  const user = currentUser(db);
  if (!roles.includes(user.role)) throw new Error('You are not allowed to do that');
  return user;
}

export const mockApi = {
  // ---------- Auth ----------
  async login({ email, password }) {
    await delay();
    const db = loadDb();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!user) throw new Error('Incorrect email or password');
    return { token: `mock-token-${user.id}`, user: publicUser(user) };
  },

  async register({ name, email, password }) {
    await delay();
    const db = loadDb();
    if (db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error('An account with this email already exists');
    }
    const user = { id: newId('u'), name: name.trim(), email: email.trim(), password, role: 'customer' };
    db.users.push(user);
    saveDb(db);
    return { token: `mock-token-${user.id}`, user: publicUser(user) };
  },

  // ---------- Categories ----------
  async getCategories() {
    await delay(100);
    return loadDb().categories;
  },

  async createCategory({ name }) {
    await delay();
    const db = loadDb();
    requireRole(db, 'admin');
    const category = { id: newId('c'), name: name.trim() };
    db.categories.push(category);
    saveDb(db);
    publishLocal('menu:updated', {});
    return category;
  },

  async updateCategory(id, { name }) {
    await delay();
    const db = loadDb();
    requireRole(db, 'admin');
    const category = db.categories.find((c) => c.id === id);
    if (!category) throw new Error('Category not found');
    category.name = name.trim();
    saveDb(db);
    publishLocal('menu:updated', {});
    return category;
  },

  async deleteCategory(id) {
    await delay();
    const db = loadDb();
    requireRole(db, 'admin');
    if (db.menuItems.some((m) => m.categoryId === id)) {
      throw new Error('Move or delete the dishes in this category first');
    }
    db.categories = db.categories.filter((c) => c.id !== id);
    saveDb(db);
    publishLocal('menu:updated', {});
  },

  // ---------- Menu items ----------
  async getMenu() {
    await delay(100);
    return loadDb().menuItems;
  },

  async createMenuItem(data) {
    await delay();
    const db = loadDb();
    requireRole(db, 'admin');
    const item = { ...data, id: newId('m'), price: Number(data.price) };
    db.menuItems.push(item);
    saveDb(db);
    publishLocal('menu:updated', {});
    return item;
  },

  async updateMenuItem(id, data) {
    await delay();
    const db = loadDb();
    requireRole(db, 'admin');
    const index = db.menuItems.findIndex((m) => m.id === id);
    if (index === -1) throw new Error('Dish not found');
    db.menuItems[index] = { ...db.menuItems[index], ...data, id, price: Number(data.price ?? db.menuItems[index].price) };
    saveDb(db);
    publishLocal('menu:updated', {});
    return db.menuItems[index];
  },

  async deleteMenuItem(id) {
    await delay();
    const db = loadDb();
    requireRole(db, 'admin');
    db.menuItems = db.menuItems.filter((m) => m.id !== id);
    saveDb(db);
    publishLocal('menu:updated', {});
  },

  // ---------- Orders ----------
  async getMyOrders() {
    await delay(100);
    const db = loadDb();
    const user = currentUser(db);
    return db.orders.filter((o) => o.customerId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getAllOrders() {
    await delay(100);
    const db = loadDb();
    requireRole(db, 'staff', 'admin');
    return [...db.orders].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async getSalesStats() {
    await delay(100);
    const db = loadDb();
    requireRole(db, 'admin');
    return salesStatsFrom(db.orders, new Date());
  },

  async createOrder({ items, orderType, address, phone, notes, paymentMethod }) {
    await delay();
    const db = loadDb();
    const user = requireRole(db, 'customer');
    if (!items.length) throw new Error('Your cart is empty');

    // Prices come from the "database", never from the browser cart.
    const lines = items.map(({ menuItemId, qty }) => {
      const dish = db.menuItems.find((m) => m.id === menuItemId);
      if (!dish || !dish.available) throw new Error(`${dish ? dish.name : 'A dish'} is no longer available`);
      return { menuItemId, name: dish.name, price: dish.price, qty };
    });
    const sub = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const fee = deliveryFee(lines, orderType);

    const order = {
      id: newId('o'),
      number: db.orders.length + 1001,
      customerId: user.id,
      customerName: user.name,
      items: lines,
      orderType,
      address: orderType === 'delivery' ? address : '',
      phone,
      notes: notes || '',
      subtotal: sub,
      deliveryFee: fee,
      total: sub + fee,
      status: 'placed',
      paymentMethod: paymentMethod || 'cash',
      paymentStatus: isPrepaid(paymentMethod) ? 'paid' : 'unpaid',
      paymentRef: isPrepaid(paymentMethod) ? `DEMO-${newId('').toUpperCase()}` : '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.orders.push(order);
    saveDb(db);
    publishLocal('order:created', order);
    return order;
  },

  async updateOrderStatus(id, status) {
    await delay();
    const db = loadDb();
    requireRole(db, 'staff', 'admin');
    const order = db.orders.find((o) => o.id === id);
    if (!order) throw new Error('Order not found');
    if (!isValidTransition(order.status, status)) {
      throw new Error(`Cannot change order from ${order.status} to ${status}`);
    }
    order.paymentStatus = paymentAfter(order.paymentStatus || 'unpaid', status);
    order.status = status;
    order.updatedAt = new Date().toISOString();
    saveDb(db);
    publishLocal('order:updated', order);
    return order;
  },

  async cancelOrder(id) {
    await delay();
    const db = loadDb();
    const user = currentUser(db);
    const order = db.orders.find((o) => o.id === id);
    if (!order) throw new Error('Order not found');
    if (user.role === 'customer' && order.customerId !== user.id) throw new Error('Not your order');
    if (!isValidTransition(order.status, 'cancelled')) throw new Error('This order can no longer be cancelled');
    order.paymentStatus = paymentAfter(order.paymentStatus || 'unpaid', 'cancelled');
    order.status = 'cancelled';
    order.updatedAt = new Date().toISOString();
    saveDb(db);
    publishLocal('order:updated', order);
    return order;
  },

  // ---------- Users ----------
  async getUsers() {
    await delay(100);
    const db = loadDb();
    requireRole(db, 'admin');
    return db.users.map(publicUser);
  },

  async createUser({ name, email, password, role }) {
    await delay();
    const db = loadDb();
    requireRole(db, 'admin');
    if (db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error('An account with this email already exists');
    }
    const user = { id: newId('u'), name: name.trim(), email: email.trim(), password, role };
    db.users.push(user);
    saveDb(db);
    return publicUser(user);
  },

  async updateUser(id, data) {
    await delay();
    const db = loadDb();
    if (requireRole(db, 'admin').id === id) throw new Error('You cannot change your own role');
    const user = db.users.find((u) => u.id === id);
    if (!user) throw new Error('User not found');
    Object.assign(user, data);
    saveDb(db);
    return publicUser(user);
  },

  async deleteUser(id) {
    await delay();
    const db = loadDb();
    if (requireRole(db, 'admin').id === id) throw new Error('You cannot delete your own account');
    db.users = db.users.filter((u) => u.id !== id);
    saveDb(db);
  },

  // ---------- Photos (kept in the browser as data URLs) ----------
  async uploadImage(file) {
    await delay();
    requireRole(loadDb(), 'admin');
    const url = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read the photo'));
      reader.readAsDataURL(file);
    });
    return { url };
  },

  // ---------- Feedback ----------
  async createFeedback({ name, email, rating, message }) {
    await delay();
    const db = loadDb();
    const feedback = { id: newId('f'), name: name.trim(), email: email.trim(), rating, message: message.trim(), createdAt: new Date().toISOString() };
    (db.feedback ||= []).unshift(feedback);
    saveDb(db);
    publishLocal('feedback:created', feedback);
    return feedback;
  },

  async getFeedback() {
    await delay(100);
    const db = loadDb();
    requireRole(db, 'admin');
    return db.feedback || [];
  },

  async deleteFeedback(id) {
    await delay();
    const db = loadDb();
    requireRole(db, 'admin');
    db.feedback = (db.feedback || []).filter((f) => f.id !== id);
    saveDb(db);
  },
};
