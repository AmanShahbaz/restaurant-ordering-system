// Categories and menu items. Every change announces 'menu:updated'.
import { Category } from '../models/Category.js';
import { MenuItem } from '../models/MenuItem.js';
import { events } from '../events.js';
import { ConflictError, NotFoundError, ValidationError } from '../errors.js';
import { cleanMenuItem, cleanName } from '../utils/validation.js';
import { deleteUploadedImage } from './imageService.js';

// ---------- Categories ----------
export function listCategories() {
  return Category.find().sort({ createdAt: 1, _id: 1 });
}

export async function createCategory(body = {}) {
  const category = await Category.create({ name: cleanName(body.name) });
  events.emit('menu:updated');
  return category;
}

export async function updateCategory(id, body = {}) {
  const category = await Category.findByIdAndUpdate(id, { name: cleanName(body.name) }, { returnDocument: 'after' });
  if (!category) throw new NotFoundError('Category not found');
  events.emit('menu:updated');
  return category;
}

export async function deleteCategory(id) {
  if (await MenuItem.exists({ categoryId: id })) {
    throw new ConflictError('Move or delete the dishes in this category first');
  }
  if (!(await Category.findByIdAndDelete(id))) throw new NotFoundError('Category not found');
  events.emit('menu:updated');
}

// ---------- Menu items ----------
async function checkedMenuItem(fields) {
  const data = cleanMenuItem(fields);
  if (!(await Category.exists({ _id: data.categoryId }))) throw new ValidationError('Choose a valid category');
  return data;
}

export function listMenu() {
  return MenuItem.find().sort({ createdAt: 1, _id: 1 });
}

export async function createMenuItem(body) {
  const item = await MenuItem.create(await checkedMenuItem(body));
  events.emit('menu:updated');
  return item;
}

// The body may be partial, e.g. { available: false }. Missing fields keep
// their current value, then the whole dish is validated.
export async function updateMenuItem(id, body) {
  const item = await MenuItem.findById(id);
  if (!item) throw new NotFoundError('Dish not found');
  const current = { ...item.toObject(), categoryId: String(item.categoryId) };
  const oldImageUrl = item.imageUrl;
  item.set(await checkedMenuItem({ ...current, ...body }));
  await item.save();
  if (item.imageUrl !== oldImageUrl) await deleteUploadedImage(oldImageUrl);
  events.emit('menu:updated');
  return item;
}

export async function deleteMenuItem(id) {
  const item = await MenuItem.findByIdAndDelete(id);
  if (!item) throw new NotFoundError('Dish not found');
  await deleteUploadedImage(item.imageUrl);
  events.emit('menu:updated');
}
