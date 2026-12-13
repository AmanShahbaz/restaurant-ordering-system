import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { navigate } from '../hooks/useHashRoute.js';
import { validateLogin, hasErrors } from '../utils/validation.js';
import FormField from '../components/FormField.jsx';
import { SHOW_DEMO } from '../config.js';

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@demo.com', password: 'customer123' },
  { label: 'Kitchen', email: 'kitchen@demo.com', password: 'kitchen123' },
  { label: 'Admin', email: 'admin@demo.com', password: 'admin123' },
];

export default function Login() {
  const { login } = useAuth();
  const notify = useToast();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateLogin(form);
    setErrors(found);
    if (hasErrors(found)) return;

    setBusy(true);
    try {
      const user = await login(form);
      notify(`Welcome back, ${user.name}!`, 'success');
      navigate(user.homeRoute);
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-card card">
      <h1>Log in</h1>
      <form onSubmit={handleSubmit} noValidate>
        {errors.form && <p className="error banner">{errors.form}</p>}
        <FormField label="Email" name="email" type="email" value={form.email} onChange={update} error={errors.email} autoComplete="email" />
        <FormField label="Password" name="password" type="password" value={form.password} onChange={update} error={errors.password} autoComplete="current-password" />
        <button className="btn btn-block" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="muted">
        New here? <a href="#/register">Create an account</a>
      </p>

      {SHOW_DEMO && (
        <div className="demo-box">
          <strong>Demo accounts</strong>
          <div className="demo-buttons">
            {DEMO_ACCOUNTS.map((a) => (
              <button key={a.label} type="button" className="btn btn-ghost btn-sm" onClick={() => setForm({ email: a.email, password: a.password })}>
                {a.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
