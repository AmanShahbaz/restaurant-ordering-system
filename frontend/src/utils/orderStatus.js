// The order life-cycle: placed -> preparing -> ready -> completed.
// An order can only be cancelled while it is still "placed".
export const ORDER_FLOW = ['placed', 'preparing', 'ready', 'completed'];

export const STATUS_LABELS = {
  placed: 'Order placed',
  preparing: 'Preparing',
  ready: 'Ready',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export function nextStatus(status) {
  const i = ORDER_FLOW.indexOf(status);
  if (i === -1 || i === ORDER_FLOW.length - 1) return null;
  return ORDER_FLOW[i + 1];
}

export function canCancel(status) {
  return status === 'placed';
}

export function isActive(status) {
  return status !== 'completed' && status !== 'cancelled';
}

export function isValidTransition(from, to) {
  if (to === 'cancelled') return canCancel(from);
  return nextStatus(from) === to;
}

export function progressPercent(status) {
  const i = ORDER_FLOW.indexOf(status);
  if (i === -1) return 0;
  return Math.round((i / (ORDER_FLOW.length - 1)) * 100);
}
