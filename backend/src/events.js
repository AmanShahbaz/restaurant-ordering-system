// Application events (observer pattern). Services announce what happened and
// the WebSocket server listens, so neither needs to know about the other.
//
// 'order:created' (order), 'order:updated' (order), 'menu:updated' (),
// 'user:changed' (userId) when a user's role changes or the user is deleted,
// 'feedback:created' (feedback)
import { EventEmitter } from 'node:events';

export const events = new EventEmitter();
