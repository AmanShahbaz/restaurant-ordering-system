// Minimal hash-based router: URLs look like http://localhost:5173/#/menu
// Hash routing works on any static web server (including nginx in Docker)
// without extra configuration.
// A query string is allowed after the path, e.g. #/menu?category=abc
import { useEffect, useState } from 'react';

// '#/menu?category=abc' -> { path: '/menu', query: URLSearchParams }
export function splitHash(hash) {
  const raw = String(hash || '').replace(/^#/, '') || '/';
  const [path, query = ''] = raw.split('?');
  return { path: path || '/', query: new URLSearchParams(query) };
}

const currentHash = () => (typeof window !== 'undefined' ? window.location.hash : '');

export function currentPath() {
  return splitHash(currentHash()).path;
}

export function navigate(path) {
  window.location.hash = path;
}

function useHashValue(read) {
  const [value, setValue] = useState(() => read(currentHash()));
  useEffect(() => {
    const onChange = () => setValue(read(currentHash()));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, [read]);
  return value;
}

const readPath = (hash) => splitHash(hash).path;

// The current path without the query string
export function useHashRoute() {
  return useHashValue(readPath);
}

// One value from the query string, e.g. useHashQuery('category')
const readers = {};
export function useHashQuery(name) {
  readers[name] ||= (hash) => splitHash(hash).query.get(name);
  return useHashValue(readers[name]);
}
