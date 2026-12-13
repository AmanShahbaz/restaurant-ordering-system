// Re-usable labelled input with an error message underneath (DRY).
export default function FormField({ label, error, as = 'input', children, ...props }) {
  const Tag = as;
  return (
    <label className="field">
      <span>{label}</span>
      {as === 'select' ? (
        <select {...props} className={error ? 'invalid' : ''}>
          {children}
        </select>
      ) : (
        <Tag {...props} className={error ? 'invalid' : ''} />
      )}
      {error && <small className="error">{error}</small>}
    </label>
  );
}
