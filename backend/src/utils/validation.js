// Server-side validation. The browser checks forms too, but anyone can call
// the API directly, so the server never trusts what it receives.
// Each function returns a clean object holding only the expected fields.
// Checking that values really are strings also blocks NoSQL injection such as
// { "email": { "$ne": null } }.
import { ValidationError } from '../errors.js';
import { ROLES } from '../models/User.js';
import { PAYMENT_METHODS } from './paymentRules.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9\s-]{10,15}$/;
const MAX_QTY = 50;
// Only photos from this site: no outside links that could track customers
const IMAGE_URL_RE = /^(\/images\/dishes\/[a-z0-9-]+\.(jpg|png|webp)|\/api\/images\/[a-f0-9]{24})$/;

function text(value, label, { min = 0, max = 100 } = {}) {
  if (value === undefined && min === 0) return '';
  if (typeof value !== 'string') throw new ValidationError(`${label} must be text`);
  const trimmed = value.trim();
  if (trimmed.length < min) throw new ValidationError(`${label} must be at least ${min} characters`);
  if (trimmed.length > max) throw new ValidationError(`${label} must be at most ${max} characters`);
  return trimmed;
}

export function cleanLogin({ email, password } = {}) {
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new ValidationError('Email and password are required');
  }
  return { email: email.trim().toLowerCase(), password };
}

export function cleanRegistration(body = {}) {
  const { email, password } = cleanLogin(body);
  const name = text(body.name, 'Name', { min: 2 });
  if (!EMAIL_RE.test(email) || email.length > 200) throw new ValidationError('Enter a valid email address');
  if (password.length < 6) throw new ValidationError('Password must be at least 6 characters');
  // bcrypt only uses the first 72 bytes of a password
  if (Buffer.byteLength(password) > 72) throw new ValidationError('Password is too long');
  return { name, email, password };
}

export function cleanRole(role) {
  if (!ROLES.includes(role)) throw new ValidationError('Choose a valid role');
  return role;
}

export function cleanName(name) {
  return text(name, 'Name', { min: 2 });
}

export function cleanMenuItem(body = {}) {
  const price = Number(body.price);
  if (!Number.isFinite(price) || price < 1 || price > 1_000_000) {
    throw new ValidationError('Price must be between 1 and 1,000,000');
  }
  return {
    name: cleanName(body.name),
    description: text(body.description, 'Description', { max: 300 }),
    price,
    categoryId: text(body.categoryId, 'Category', { min: 1 }),
    emoji: text(body.emoji, 'Icon', { max: 16 }) || '🍽️',
    available: body.available !== false,
    imageUrl: cleanImageUrl(body.imageUrl),
  };
}

function cleanImageUrl(url) {
  if (url === undefined || url === null || url === '') return '';
  if (typeof url !== 'string' || !IMAGE_URL_RE.test(url)) throw new ValidationError('Invalid photo');
  return url;
}

export function cleanFeedback(body = {}) {
  const email = text(body.email, 'Email', { min: 1, max: 200 }).toLowerCase();
  if (!EMAIL_RE.test(email)) throw new ValidationError('Enter a valid email address');
  if (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) {
    throw new ValidationError('Choose a rating from 1 to 5 stars');
  }
  return {
    name: cleanName(body.name),
    email,
    rating: body.rating,
    message: text(body.message, 'Message', { min: 5, max: 1000 }),
  };
}

export function cleanOrder(body = {}) {
  if (!['pickup', 'delivery'].includes(body.orderType)) throw new ValidationError('Choose pickup or delivery');
  const phone = text(body.phone, 'Phone number', { max: 20 });
  if (!PHONE_RE.test(phone)) throw new ValidationError('Enter a valid phone number');
  return {
    items: cleanOrderItems(body.items),
    orderType: body.orderType,
    address: body.orderType === 'delivery' ? text(body.address, 'Delivery address', { min: 5, max: 300 }) : '',
    phone,
    notes: text(body.notes, 'Notes', { max: 500 }),
    paymentMethod: cleanPaymentMethod(body.paymentMethod),
  };
}

// Cash if not given (older clients); otherwise one of the known methods
function cleanPaymentMethod(method) {
  if (method === undefined) return 'cash';
  if (!PAYMENT_METHODS.includes(method)) throw new ValidationError('Choose a payment method');
  return method;
}

// Also merges repeated lines for the same dish into one
function cleanOrderItems(items) {
  if (!Array.isArray(items) || items.length === 0) throw new ValidationError('Your cart is empty');
  const quantities = new Map();
  for (const item of items) {
    const menuItemId = text(item?.menuItemId, 'Dish', { min: 1 });
    if (!Number.isInteger(item.qty) || item.qty < 1) {
      throw new ValidationError('Quantity must be a positive whole number');
    }
    const qty = (quantities.get(menuItemId) || 0) + item.qty;
    if (qty > MAX_QTY) throw new ValidationError(`You can order at most ${MAX_QTY} of each dish`);
    quantities.set(menuItemId, qty);
  }
  return [...quantities].map(([menuItemId, qty]) => ({ menuItemId, qty }));
}
