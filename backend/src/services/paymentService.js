// Payments. Orders paid "online" or by "card" go through takePayment().
//
// DEMO ONLY: this project has no payment provider (such as Stripe, JazzCash or
// Easypaisa), so takePayment() simulates a successful payment and returns a
// demo reference. No card details are collected and no money moves. To take
// real payments, replace the body of takePayment() with a call to a provider's
// API (the provider collects the card details on its own secure page).
import { randomBytes } from 'node:crypto';
import { isPrepaid } from '../utils/paymentRules.js';

export async function takePayment({ method }) {
  if (!isPrepaid(method)) {
    // Cash or card on delivery: collected when the order is handed over
    return { paymentStatus: 'unpaid', paymentRef: '' };
  }
  return { paymentStatus: 'paid', paymentRef: `DEMO-${randomBytes(4).toString('hex').toUpperCase()}` };
}
