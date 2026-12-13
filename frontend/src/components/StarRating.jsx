// Five clickable stars. Without onChange it only displays the rating.
export default function StarRating({ value, onChange }) {
  if (!onChange) {
    return (
      <span className="stars" aria-label={`${value} out of 5 stars`}>
        {'★'.repeat(value)}
        <span className="stars-off">{'★'.repeat(5 - value)}</span>
      </span>
    );
  }
  return (
    <div className="stars stars-input" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          className={n <= value ? 'on' : ''}
          onClick={() => onChange(n)}
        >
          ★
        </button>
      ))}
    </div>
  );
}
