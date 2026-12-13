import { useEffect, useId, useRef, useState } from 'react';

// A navbar button that opens a list of links. Closes on outside click,
// Escape, or choosing a link. On small screens it opens inline (CSS).
export default function NavDropdown({ label, items, active = false }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const button = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={`nav-dropdown ${open ? 'open' : ''}`} ref={ref}>
      <button
        ref={button}
        type="button"
        className={`nav-link ${active ? 'active' : ''}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        {label} <span className="caret" aria-hidden="true">▾</span>
      </button>
      {open && (
        <ul className="nav-menu" id={id}>
          {items.map((item) => (
            <li key={item.href}>
              <a href={item.href} className={item.active ? 'active' : ''} onClick={() => setOpen(false)}>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
