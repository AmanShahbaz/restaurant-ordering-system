import { User } from '../models/User.js';
import { events } from '../events.js';
import { ForbiddenError, NotFoundError } from '../errors.js';
import { createAccount } from './authService.js';
import { cleanName, cleanRole } from '../utils/validation.js';

export function listUsers() {
  return User.find().sort({ role: 1, name: 1 });
}

export function createUser(body = {}) {
  return createAccount(body, cleanRole(body.role));
}

export async function updateUser(id, body = {}, currentUser) {
  const user = await User.findById(id);
  if (!user) throw new NotFoundError('User not found');
  if (body.name !== undefined) user.name = cleanName(body.name);
  if (body.role !== undefined) {
    // Stops the last admin from locking everyone out
    if (user.id === currentUser.id) throw new ForbiddenError('You cannot change your own role');
    user.role = cleanRole(body.role);
  }
  const roleChanged = user.isModified('role');
  await user.save();
  if (roleChanged) events.emit('user:changed', user.id);
  return user;
}

export async function deleteUser(id, currentUser) {
  if (id === currentUser.id) throw new ForbiddenError('You cannot delete your own account');
  const user = await User.findByIdAndDelete(id);
  if (!user) throw new NotFoundError('User not found');
  events.emit('user:changed', user.id);
}
