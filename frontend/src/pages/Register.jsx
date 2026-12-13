import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { navigate } from '../hooks/useHashRoute.js';
import { validateRegistration, hasErrors } from '../utils/validation.js';
import FormField from '../components/FormField.jsx';

export default function Register() {
  const { register } = useAuth();
  const notify = useToast();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateRegistration(form);
    setErrors(found);
    if (hasErrors(found)) return;

    setBusy(true);
    try {
      const { name, email, password } = form;
      const user = await register({ name, email, password });
      notify('Account created – enjoy your meal!', 'success');
      navigate(user.homeRoute);
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-card card">
      <h1>Create an account</h1>
      <form onSubmit={handleSubmit} noValidate>
        {errors.form && <p className="error banner">{errors.form}</p>}
        <FormField label="Full name" name="name" value={form.name} onChange={update} error={errors.name} autoComplete="name" />
        <FormField label="Email" name="email" type="email" value={form.email} onChange={update} error={errors.email} autoComplete="email" />
        <FormField label="Password" name="password" type="password" value={form.password} onChange={update} error={errors.password} autoComplete="new-password" />
        <FormField label="Confirm password" name="confirm" type="password" value={form.confirm} onChange={update} error={errors.confirm} autoComplete="new-password" />
        <button className="btn btn-block" disabled={busy}>
          {busy ? 'Creating account…' : 'Sign up'}
        </button>
      </form>
      <p className="muted">
        Already have an account? <a href="#/login">Log in</a>
      </p>
    </div>
  );
}
