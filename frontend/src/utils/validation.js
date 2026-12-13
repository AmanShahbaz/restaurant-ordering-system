import { validatePaymentMethod } from './payment.js';

// Form validation. Each function returns an object of field -> message.
// An empty object means the input is valid.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9\s-]{10,15}$/;

export function isValidEmail(email) {
  return EMAIL_RE.test(String(email || '').trim());
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!isValidEmail(email)) errors.email = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  return errors;
}

export function validateNewUser({ name, email, password }) {
  const errors = {};
  if (!name || name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!isValidEmail(email)) errors.email = 'Enter a valid email address';
  if (!password || password.length < 6) errors.password = 'Password must be at least 6 characters';
  return errors;
}

export function validateRegistration({ confirm, ...user }) {
  const errors = validateNewUser(user);
  if (user.password !== confirm) errors.confirm = 'Passwords do not match';
  return errors;
}

export function validateMenuItem({ name, price, categoryId }) {
  const errors = {};
  if (!name || name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  const p = Number(price);
  if (price === '' || Number.isNaN(p) || p <= 0) errors.price = 'Price must be greater than 0';
  if (!categoryId) errors.categoryId = 'Choose a category';
  return errors;
}

export function validateCategory({ name }) {
  const errors = {};
  if (!name || name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  return errors;
}

export function validateCheckout({ orderType, address, phone, paymentMethod }) {
  const errors = {};
  const paymentProblem = validatePaymentMethod(paymentMethod);
  if (paymentProblem) errors.paymentMethod = paymentProblem;
  if (!['pickup', 'delivery'].includes(orderType)) errors.orderType = 'Choose pickup or delivery';
  if (!PHONE_RE.test(String(phone || '').trim())) errors.phone = 'Enter a valid phone number';
  if (orderType === 'delivery' && (!address || address.trim().length < 5)) {
    errors.address = 'Enter a delivery address';
  }
  return errors;
}

export function validateFeedback({ name, email, rating, message }) {
  const errors = {};
  if (!name || name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!isValidEmail(email)) errors.email = 'Enter a valid email address';
  if (!(rating >= 1 && rating <= 5)) errors.rating = 'Choose a rating';
  if (!message || message.trim().length < 5) errors.message = 'Please write at least a few words';
  return errors;
}

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

// Returns an error message, or '' if the file can be uploaded
export function checkPhotoFile(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file?.type)) return 'Choose a JPG, PNG or WebP image';
  if (file.size > MAX_PHOTO_BYTES) return 'The photo must be 2 MB or smaller';
  return '';
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}
