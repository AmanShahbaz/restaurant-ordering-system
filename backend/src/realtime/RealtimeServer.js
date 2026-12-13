// WebSocket server. Listens for application events and pushes them to the
// right browsers as JSON: { "type": "order:updated", "payload": {...} }
import { WebSocketServer } from 'ws';
import { authenticateToken } from '../services/authService.js';
import { events } from '../events.js';
import { AppError } from '../errors.js';

const HEARTBEAT_MS = 30_000;
export const CLOSE_UNAUTHORISED = 4401; // tells the browser to log out
const CLOSE_SERVER_ERROR = 1011; // the browser will try again

export class RealtimeServer {
  // socket -> { userId, role }
  #clients = new Map();
  #listeners = {
    'order:created': (order) => this.#sendOrder('order:created', order),
    'order:updated': (order) => this.#sendOrder('order:updated', order),
    'menu:updated': () => this.#send('menu:updated', {}, () => true), // everyone, guests too
    'user:changed': (userId) => this.#disconnectUser(userId),
    'feedback:created': (feedback) => this.#send('feedback:created', feedback, ({ role }) => role === 'admin'),
  };

  constructor(httpServer) {
    this.wss = new WebSocketServer({ server: httpServer, path: '/ws', maxPayload: 1024 });
    this.wss.on('connection', (socket, req) => this.#onConnection(socket, req));
    for (const [name, listener] of Object.entries(this.#listeners)) events.on(name, listener);
    this.heartbeat = setInterval(() => this.#checkConnections(), HEARTBEAT_MS);
  }

  async #onConnection(socket, req) {
    socket.isAlive = true;
    socket.on('pong', () => (socket.isAlive = true));
    socket.on('close', () => this.#clients.delete(socket));
    socket.on('error', (err) => console.warn('WebSocket error:', err.message));

    try {
      const token = new URL(req.url, 'http://localhost').searchParams.get('token');
      // No token = a visitor who is not logged in. They only receive public
      // events (menu changes). A token that is present but invalid is refused.
      const client = token ? await this.#identify(token) : { userId: null, role: 'guest' };
      if (socket.readyState !== socket.OPEN) return;
      this.#clients.set(socket, client);
      // From now on this browser will not miss any events
      socket.send(JSON.stringify({ type: 'connection:ready', payload: {} }));
    } catch (err) {
      socket.close(err instanceof AppError ? CLOSE_UNAUTHORISED : CLOSE_SERVER_ERROR);
    }
  }

  async #identify(token) {
    const user = await authenticateToken(token);
    return { userId: user.id, role: user.role };
  }

  // Orders hold personal details (address, phone), so only the kitchen, the
  // admins and the customer who placed the order may receive them.
  #sendOrder(type, order) {
    const customerId = String(order.customerId);
    this.#send(type, order, ({ userId, role }) => role === 'staff' || role === 'admin' || userId === customerId);
  }

  #send(type, payload, isAllowed) {
    const message = JSON.stringify({ type, payload });
    for (const [socket, client] of this.#clients) {
      if (isAllowed(client) && socket.readyState === socket.OPEN) socket.send(message);
    }
  }

  #disconnectUser(userId) {
    for (const [socket, client] of this.#clients) {
      if (client.userId === userId) {
        this.#clients.delete(socket);
        socket.close(CLOSE_UNAUTHORISED);
      }
    }
  }

  // Ping every browser; drop those that did not answer the previous ping
  #checkConnections() {
    for (const socket of this.wss.clients) {
      if (!socket.isAlive) {
        socket.terminate();
        continue;
      }
      socket.isAlive = false;
      socket.ping();
    }
  }

  close() {
    clearInterval(this.heartbeat);
    for (const [name, listener] of Object.entries(this.#listeners)) events.off(name, listener);
    for (const socket of this.wss.clients) socket.terminate();
    this.wss.close();
  }
}
