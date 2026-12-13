import { MenuItem } from '../models/MenuItem.js';
import { Order } from '../models/Order.js';
import { nextOrderNumber } from '../models/Counter.js';
import { events } from '../events.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../errors.js';
import { calculateTotals, isValidTransition } from '../utils/orderRules.js';
import { paymentAfterStatusChange } from '../utils/paymentRules.js';
import { takePayment } from './paymentService.js';
import { cleanOrder } from '../utils/validation.js';

export function listCustomerOrders(customerId) {
  return Order.find({ customerId }).sort({ number: -1 });
}

export function listAllOrders() {
  return Order.find().sort({ number: 1 });
}

export async function createOrder(body, customer) {
  const { items, ...details } = cleanOrder(body);
  const lines = await priceLines(items);
  const totals = calculateTotals(lines, details.orderType);
  // Online and card payments are taken before the order is saved
  const payment = await takePayment({ method: details.paymentMethod, amount: totals.total });
  const order = await Order.create({
    ...details,
    ...totals,
    ...payment,
    items: lines,
    number: await nextOrderNumber(),
    customerId: customer.id,
    customerName: customer.name,
  });
  events.emit('order:created', order);
  return order;
}

// Names and prices come from the database, never from the browser
async function priceLines(items) {
  const dishes = await MenuItem.find({ _id: { $in: items.map((i) => i.menuItemId) } });
  return items.map(({ menuItemId, qty }) => {
    const dish = dishes.find((d) => d.id === menuItemId);
    if (!dish?.available) throw new ConflictError(`${dish ? dish.name : 'A dish'} is no longer available`);
    return { menuItemId, name: dish.name, price: dish.price, qty };
  });
}

export async function updateStatus(id, status) {
  const order = await Order.findById(id);
  if (!order) throw new NotFoundError('Order not found');
  return changeStatus(order, status);
}

export async function cancelOwnOrder(id, customer) {
  const order = await Order.findById(id);
  if (!order) throw new NotFoundError('Order not found');
  if (String(order.customerId) !== customer.id) throw new ForbiddenError('Not your order');
  return changeStatus(order, 'cancelled');
}

async function changeStatus(order, status) {
  if (!isValidTransition(order.status, status)) {
    throw new ConflictError(
      status === 'cancelled' ? 'This order can no longer be cancelled' : `Cannot change order from ${order.status} to ${status}`
    );
  }
  // Only update if the status is still what we read. If a customer cancels at
  // the same moment as the kitchen starts cooking, only one of them succeeds.
  const updated = await Order.findOneAndUpdate(
    { _id: order.id, status: order.status },
    { status, paymentStatus: paymentAfterStatusChange(order.paymentStatus, status) },
    { returnDocument: 'after' }
  );
  if (!updated) throw new ConflictError('This order was just changed by someone else');
  events.emit('order:updated', updated);
  return updated;
}
