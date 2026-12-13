import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useRealtime } from '../hooks/useRealtime.js';
import { validateCategory, hasErrors } from '../utils/validation.js';

// Admin CRUD for categories
export default function AdminCategories() {
  const notify = useToast();
  const [categories, setCategories] = useState([]);
  const [menu, setMenu] = useState([]);
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState({ id: null, name: '' });
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [cats, items] = await Promise.all([api.getCategories(), api.getMenu()]);
    setCategories(cats);
    setMenu(items);
  }, []);

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, [load]);

  useRealtime(['menu:updated'], () => load().catch((err) => setError(err.message)));

  async function create(e) {
    e.preventDefault();
    const found = validateCategory({ name: newName });
    if (hasErrors(found)) return setError(found.name);
    try {
      await api.createCategory({ name: newName });
      setNewName('');
      setError('');
      notify('Category added', 'success');
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveEdit(e) {
    e.preventDefault();
    const found = validateCategory(editing);
    if (hasErrors(found)) return setError(found.name);
    try {
      await api.updateCategory(editing.id, { name: editing.name });
      setEditing({ id: null, name: '' });
      setError('');
      notify('Category renamed', 'success');
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(cat) {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await api.deleteCategory(cat.id);
      notify('Category deleted', 'success');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  const countFor = (id) => menu.filter((m) => m.categoryId === id).length;

  return (
    <section className="card narrow">
      <h1>Categories</h1>
      {error && <p className="error banner">{error}</p>}

      <form className="row" onSubmit={create}>
        <input placeholder="New category name" value={newName} onChange={(e) => setNewName(e.target.value)} aria-label="New category name" />
        <button className="btn">Add</button>
      </form>

      <ul className="list">
        {categories.map((c) => (
          <li key={c.id}>
            {editing.id === c.id ? (
              <form className="row grow" onSubmit={saveEdit}>
                <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} aria-label="Category name" autoFocus />
                <button className="btn btn-sm">Save</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing({ id: null, name: '' })}>Cancel</button>
              </form>
            ) : (
              <>
                <span>
                  {c.name} <small className="muted">({countFor(c.id)} dishes)</small>
                </span>
                <span className="actions">
                  <button className="link" onClick={() => setEditing({ id: c.id, name: c.name })}>Rename</button>
                  <button className="link danger" onClick={() => remove(c)}>Delete</button>
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
