import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useRealtime } from '../hooks/useRealtime.js';
import StarRating from '../components/StarRating.jsx';

// Admins read and delete customer feedback. New feedback appears live.
export default function AdminFeedback() {
  const notify = useToast();
  const [items, setItems] = useState([]);

  const load = useCallback(async () => {
    try {
      setItems(await api.getFeedback());
    } catch (err) {
      notify(err.message, 'error');
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  useRealtime(['feedback:created'], ({ payload }) => {
    notify(`New ${payload.rating}★ feedback from ${payload.name}`, 'success');
    load();
  });

  async function remove(item) {
    if (!window.confirm(`Delete the feedback from ${item.name}?`)) return;
    try {
      await api.deleteFeedback(item.id);
      notify('Feedback deleted', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
    await load();
  }

  const average = items.length ? items.reduce((sum, f) => sum + f.rating, 0) / items.length : 0;

  return (
    <section>
      <div className="page-head">
        <h1>Customer feedback</h1>
        {items.length > 0 && (
          <span className="muted">
            Average {average.toFixed(1)} ★ from {items.length} review{items.length > 1 ? 's' : ''}
          </span>
        )}
      </div>
      {items.length === 0 && <p className="card empty muted">No feedback yet.</p>}
      <div className="feedback-list">
        {items.map((f) => (
          <article key={f.id} className="card">
            <header className="order-head">
              <StarRating value={f.rating} />
              <button className="link danger" onClick={() => remove(f)}>Delete</button>
            </header>
            <p className="feedback-message">{f.message}</p>
            <p className="muted small">
              {f.name} · <a href={`mailto:${f.email}`}>{f.email}</a> · {new Date(f.createdAt).toLocaleString()}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
