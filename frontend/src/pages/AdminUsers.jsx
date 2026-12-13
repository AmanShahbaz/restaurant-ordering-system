import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { validateNewUser, hasErrors } from '../utils/validation.js';
import FormField from '../components/FormField.jsx';

const EMPTY = { name: '', email: '', password: '', role: 'staff' };
const ROLE_OPTIONS = [
  <option key="customer" value="customer">Customer</option>,
  <option key="staff" value="staff">Kitchen staff</option>,
  <option key="admin" value="admin">Administrator</option>,
];

// Admin CRUD for user accounts. This is the only way to create staff accounts,
// because public sign-ups are always customers.
export default function AdminUsers() {
  const { user: me } = useAuth();
  const notify = useToast();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setUsers(await api.getUsers());
    } catch (err) {
      notify(err.message, 'error');
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function create(e) {
    e.preventDefault();
    const found = validateNewUser(form);
    setErrors(found);
    if (hasErrors(found)) return;

    setBusy(true);
    try {
      await api.createUser(form);
      setForm(EMPTY);
      notify('User added', 'success');
      await load();
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function changeRole(user, role) {
    try {
      await api.updateUser(user.id, { role });
      notify(`${user.name}'s role was changed`, 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
    await load();
  }

  async function remove(user) {
    if (!window.confirm(`Delete the account of ${user.name}?`)) return;
    try {
      await api.deleteUser(user.id);
      notify('User deleted', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
    await load();
  }

  return (
    <section className="two-col wide-left">
      <div className="card">
        <h1>Users</h1>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <select value={u.role} disabled={u.id === me.id} onChange={(e) => changeRole(u, e.target.value)} aria-label={`Role of ${u.name}`}>
                    {ROLE_OPTIONS}
                  </select>
                </td>
                <td className="actions">
                  {u.id === me.id ? (
                    <span className="muted small">You</span>
                  ) : (
                    <button className="link danger" onClick={() => remove(u)}>Delete</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form className="card" onSubmit={create} noValidate>
        <h2>Add a user</h2>
        {errors.form && <p className="error banner">{errors.form}</p>}
        <FormField label="Full name" name="name" value={form.name} onChange={update} error={errors.name} autoComplete="off" />
        <FormField label="Email" name="email" type="email" value={form.email} onChange={update} error={errors.email} autoComplete="off" />
        <FormField label="Password" name="password" type="password" value={form.password} onChange={update} error={errors.password} autoComplete="new-password" />
        <FormField label="Role" as="select" name="role" value={form.role} onChange={update}>
          {ROLE_OPTIONS}
        </FormField>
        <button className="btn" disabled={busy}>Add user</button>
      </form>
    </section>
  );
}
