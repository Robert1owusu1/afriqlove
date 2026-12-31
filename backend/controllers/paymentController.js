import crypto from 'crypto';
import { env } from '../config/env.js';
import { findPayment, settlePayment, startPayment } from '../services/payments.js';
import { HttpError } from '../utils/httpError.js';
import { findOwnedOrder, mayOpenOrder } from './orderController.js';

export const initializePayment = async (req, res) => {
  const { orderId, paymentMethod } = req.valid.body;
  const order = await findOwnedOrder(orderId, req);
  res.json(await startPayment({ order, email: order.email, paymentMethod }));
};

export const verifyPayment = async (req, res) => {
  const { reference } = req.valid.body;
  const payment = await findPayment(reference);
  if (!payment || !mayOpenOrder({ id: payment.orderId, userId: payment.userId }, req)) throw new HttpError(404, 'Payment not found');
  const { status, orderId } = await settlePayment(reference);
  // A duplicate means the order was already paid; the extra payment is flagged for a refund.
  res.json({ status, orderId, paid: status === 'success' || status === 'duplicate' });
};

// req.body is the untouched bytes Paystack signed.
export const paystackWebhook = async (req, res) => {
  if (!env.PAYSTACK_SECRET_KEY) throw new HttpError(503, 'Payments are not set up');
  if (!Buffer.isBuffer(req.body)) throw new HttpError(400, 'Invalid request');
  const expected = crypto.createHmac('sha512', env.PAYSTACK_SECRET_KEY).update(req.body).digest();
  const received = Buffer.from(req.get('x-paystack-signature') ?? '', 'hex');
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) {
    throw new HttpError(401, 'Invalid signature');
  }
  const event = JSON.parse(req.body.toString('utf8'));
  // The event only tells us which payment to check. An error here makes Paystack try again later.
  if (event.event === 'charge.success' && typeof event.data?.reference === 'string') {
    await settlePayment(event.data.reference);
  }
  res.sendStatus(200);
};
