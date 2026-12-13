// React hook: run a callback whenever a real-time event of one of the
// given types arrives. Unsubscribes automatically when the page closes.
import { useEffect, useRef } from 'react';
import { subscribe } from '../services/realtime.js';

export function useRealtime(types, handler) {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  const key = types.join(',');
  useEffect(() => {
    const wanted = key.split(',');
    return subscribe((event) => {
      if (wanted.includes(event.type)) handlerRef.current(event);
    });
  }, [key]);
}
