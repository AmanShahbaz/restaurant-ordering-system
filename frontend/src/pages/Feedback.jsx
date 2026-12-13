import { useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { validateFeedback, hasErrors } from '../utils/validation.js';
import FormField from '../components/FormField.jsx';
import StarRating from '../components/StarRating.jsx';

// Public feedback form. Logged-in users get their name and email filled in.
export default function Feedback() {
  const { user } = useAuth();
  const empty = { name: user?.name || '', email: user?.email || '', rating: 0, message: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const found = validateFeedback(form);
    setErrors(found);
    if (hasErrors(found)) return;

    setBusy(true);
    try {
      await api.createFeedback(form);
      setSent(true);
      setForm(empty);
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <section className="card empty narrow">
        <h1>Thank you! 🙏</h1>
        <p className="muted">Your feedback has been sent to our team.</p>
        <div className="row center">
          <a href="#/menu" className="btn">Back to the menu</a>
          <button className="btn btn-ghost" onClick={() => setSent(false)}>Send more feedback</button>
        </div>
      </section>
    );
  }

  return (
    <form className="card narrow" onSubmit={submit} noValidate>
      <h1>Feedback</h1>
      <p className="muted">Tell us how we did – we read every message.</p>
      {errors.form && <p className="error banner">{errors.form}</p>}
      <div className="field">
        <span>Your rating</span>
        <StarRating value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
        {errors.rating && <small className="error">{errors.rating}</small>}
      </div>
      <FormField label="Your name" name="name" value={form.name} onChange={update} error={errors.name} autoComplete="name" />
      <FormField label="Your email" name="email" type="email" value={form.email} onChange={update} error={errors.email} autoComplete="email" />
      <FormField label="Message" as="textarea" rows={4} name="message" value={form.message} onChange={update} error={errors.message} maxLength={1000} />
      <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send feedback'}</button>
    </form>
  );
}
