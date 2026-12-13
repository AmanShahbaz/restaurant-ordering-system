// Real-time event layer (observer / publish–subscribe pattern).
//
// Real mode: opens a native browser WebSocket to WS_URL. The server
//   sends JSON messages shaped like { "type": "order:updated", "payload": {...} }.
// Mock mode: uses BroadcastChannel so separate browser tabs on the same
//   computer receive each other's events, imitating a WebSocket server.
//
// Event types: order:created, order:updated, menu:updated
// plus connection:status with payload 'open' | 'closed'.
import { USE_MOCK, WS_URL } from '../config.js';
import { announceSessionExpired } from './session.js';

const CLOSE_UNAUTHORISED = 4401; // sent by the server when the login is not valid

const listeners = new Set();
let channel = null;
let socket = null;
let reconnectTimer = null;
let status = 'closed';

function emit(event) {
  listeners.forEach((fn) => fn(event));
}

function setStatus(next) {
  status = next;
  emit({ type: 'connection:status', payload: next });
}

function getChannel() {
  if (!channel && typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel('spice-route-events');
    channel.onmessage = (e) => emit(e.data);
  }
  return channel;
}

export function connectRealtime(token) {
  if (USE_MOCK) {
    getChannel();
    setStatus('open');
    return;
  }
  if (socket && socket.readyState <= 1) return; // CONNECTING or OPEN

  socket = new WebSocket(`${WS_URL}?token=${encodeURIComponent(token || '')}`);
  socket.onmessage = (e) => {
    let event;
    try {
      event = JSON.parse(e.data);
    } catch {
      console.warn('Ignored non-JSON WebSocket message', e.data);
      return;
    }
    // The server sends connection:ready once it has checked the token
    if (event.type === 'connection:ready') setStatus('open');
    else emit(event);
  };
  socket.onclose = (e) => {
    setStatus('closed');
    clearTimeout(reconnectTimer);
    if (e.code === CLOSE_UNAUTHORISED) return announceSessionExpired();
    // Try again after 3 seconds (e.g. if the server restarted)
    reconnectTimer = setTimeout(() => connectRealtime(token), 3000);
  };
}

export function disconnectRealtime() {
  clearTimeout(reconnectTimer);
  if (socket) {
    socket.onclose = null;
    socket.close();
    socket = null;
  }
  setStatus('closed');
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getConnectionStatus() {
  return status;
}

// Mock mode only: tell this tab and all other tabs about a change.
export function publishLocal(type, payload) {
  const event = { type, payload };
  emit(event);
  getChannel()?.postMessage(event);
}
