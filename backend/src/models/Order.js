import mongoose from 'mongoose';
import { schemaOptions } from './jsonOptions.js';
import { ORDER_STATUSES } from '../utils/orderRules.js';
import { PAYMENT_METHODS, PAYMENT_STATUSES } from '../utils/paymentRules.js';

const { ObjectId } = mongoose.Schema.Types;

// Name and price are copied into the order, so later menu changes never
// alter an order that has already been placed.
const orderLineSchema = new mongoose.Schema(
  {
    menuItemId: { type: ObjectId, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    number: { type: Number, required: true, unique: true },
    customerId: { type: ObjectId, ref: 'User', required: true, index: true },
    customerName: { type: String, required: true },
    items: [orderLineSchema],
    orderType: { type: String, enum: ['pickup', 'delivery'], required: true },
    address: { type: String, default: '' },
    phone: { type: String, required: true },
    notes: { type: String, default: '' },
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, required: true },
    total: { type: Number, required: true },
    status: { type: String, enum: ORDER_STATUSES, default: 'placed' },
    // Older orders without these fields are read as cash / unpaid
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: 'cash' },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'unpaid' },
    paymentRef: { type: String, default: '' },
  },
  schemaOptions
);

export const Order = mongoose.model('Order', orderSchema);
