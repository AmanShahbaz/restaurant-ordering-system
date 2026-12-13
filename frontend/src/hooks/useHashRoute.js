// Minimal hash-based router: URLs look like http://localhost:5173/#/menu
// Hash routing works on any static web server (including nginx in Docker)
// without extra configuration.
import { useEffect, useState } from 'react';

export function currentPath() {
  const hash = typeof window !== 'undefined' ? window.location.hash : '';
  return hash.replace(/^#/, '') || '/';
}

export function navigate(path) {
  window.location.hash = path;
}

export function useHashRoute() {
  const [path, setPath] = useState(currentPath());
  useEffect(() => {
    const onChange = () => setPath(currentPath());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return path;
}
