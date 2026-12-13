import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useRealtime } from '../hooks/useRealtime.js';
import { formatPrice } from '../utils/cart.js';
import { validateMenuItem, hasErrors, checkPhotoFile } from '../utils/validation.js';
import DishImage from '../components/DishImage.jsx';
import FormField from '../components/FormField.jsx';

const EMPTY = { name: '', description: '', price: '', categoryId: '', emoji: '🍽️', imageUrl: '', available: true };

// Admin CRUD for menu items: Create, Read, Update, Delete
export default function AdminMenu() {
  const notify = useToast();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const [menu, cats] = await Promise.all([api.getMenu(), api.getCategories()]);
    setItems(menu);
    setCategories(cats);
  }, []);

  useEffect(() => {
    load().catch((err) => notify(err.message, 'error'));
  }, [load, notify]);

  useRealtime(['menu:updated'], () => load().catch((err) => notify(err.message, 'error')));

  const update = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  // Uploads straight away; the dish uses the photo once the form is saved
  async function uploadPhoto(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const problem = checkPhotoFile(file);
    if (problem) return setErrors({ ...errors, imageUrl: problem });

    setUploading(true);
    try {
      const { url } = await api.uploadImage(file);
      setForm((f) => ({ ...f, imageUrl: url }));
      setErrors(({ imageUrl: _old, ...rest }) => rest);
    } catch (err) {
      setErrors({ ...errors, imageUrl: err.message });
    } finally {
      setUploading(false);
    }
  }

  function startEdit(item) {
    setEditingId(item.id);
    setForm({ ...EMPTY, ...item, price: String(item.price) });
    setErrors({});
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY);
    setErrors({});
  }

  async function save(e) {
    e.preventDefault();
    const found = validateMenuItem(form);
    setErrors(found);
    if (hasErrors(found)) return;

    setBusy(true);
    const data = { ...form, price: Number(form.price) };
    try {
      if (editingId) {
        await api.updateMenuItem(editingId, data);
        notify('Dish updated', 'success');
      } else {
        await api.createMenuItem(data);
        notify('Dish added', 'success');
      }
      resetForm();
      await load();
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function toggleAvailable(item) {
    try {
      await api.updateMenuItem(item.id, { available: !item.available });
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await api.deleteMenuItem(item.id);
      notify('Dish deleted', 'success');
      if (editingId === item.id) resetForm();
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  const categoryName = (id) => categories.find((c) => c.id === id)?.name || '—';

  return (
    <section className="two-col wide-left">
      <div className="card">
        <h1>Menu items</h1>
        <table className="table">
          <thead>
            <tr>
              <th></th>
              <th>Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Available</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className={editingId === item.id ? 'selected' : ''}>
                <td><DishImage item={item} small /></td>
                <td>{item.name}</td>
                <td>{categoryName(item.categoryId)}</td>
                <td>{formatPrice(item.price)}</td>
                <td>
                  <label className="switch">
                    <input type="checkbox" checked={item.available} onChange={() => toggleAvailable(item)} aria-label={`${item.name} available`} />
                    <span />
                  </label>
                </td>
                <td className="actions">
                  <button className="link" onClick={() => startEdit(item)}>Edit</button>
                  <button className="link danger" onClick={() => remove(item)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form className="card" onSubmit={save} noValidate>
        <h2>{editingId ? 'Edit dish' : 'Add a dish'}</h2>
        {errors.form && <p className="error banner">{errors.form}</p>}
        <FormField label="Name" name="name" value={form.name} onChange={update} error={errors.name} />
        <FormField label="Description" as="textarea" rows={2} name="description" value={form.description} onChange={update} />
        <div className="row">
          <FormField label="Price (Rs)" name="price" type="number" min="1" value={form.price} onChange={update} error={errors.price} />
          <FormField label="Icon (emoji)" name="emoji" value={form.emoji} onChange={update} maxLength={4} />
        </div>
        <div className="field">
          <span>Photo</span>
          <div className="photo-field">
            <DishImage item={form} small />
            <label className="btn btn-ghost btn-sm">
              {uploading ? 'Uploading…' : form.imageUrl ? 'Change photo' : 'Upload photo'}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto} hidden disabled={uploading} />
            </label>
            {form.imageUrl && (
              <button type="button" className="link danger" onClick={() => setForm({ ...form, imageUrl: '' })}>Remove</button>
            )}
          </div>
          <small className="muted">JPG, PNG or WebP, up to 2 MB. Without a photo the icon is shown.</small>
          {errors.imageUrl && <small className="error">{errors.imageUrl}</small>}
        </div>
        <FormField label="Category" as="select" name="categoryId" value={form.categoryId} onChange={update} error={errors.categoryId}>
          <option value="">Choose…</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </FormField>
        <label className="check">
          <input type="checkbox" name="available" checked={form.available} onChange={update} /> Available to order
        </label>
        <div className="row">
          <button className="btn" disabled={busy || uploading}>{editingId ? 'Save changes' : 'Add dish'}</button>
          {editingId && (
            <button type="button" className="btn btn-ghost" onClick={resetForm}>Cancel</button>
          )}
        </div>
      </form>
    </section>
  );
}
