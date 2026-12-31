// Starting and settling payments. This is the only code that can mark an order as paid.
import crypto from 'crypto';
import pool, { withTransaction } from '../config/db.js';
import { HttpError } from '../utils/httpError.js';
import { recordAudit } from './audit.js';
import { sendOrderEmails } from './orderEmails.js';
import { paystack } from './paystack.js';
import { holdStock, syncStock } from './stock.js';

const CHANNELS = { card: ['card'], momo: ['mobile_money'] };

// Paystack's words for a payment the customer may still approve, for example on their phone.
const IN_PROGRESS = ['ongoing', 'pending', 'processing', 'queued'];
const WAIT_MINUTES = 15;

// Mobile Money can be approved after the payment window is closed. Earlier attempts are checked
// with Paystack before a new one starts, so nobody is charged twice for one order.
const checkEarlierPayments = async (orderId) => {
  const [earlier] = await pool.execute(
    `SELECT reference, created_at > DATE_SUB(NOW(), INTERVAL ${WAIT_MINUTES} MINUTE) AS recent FROM payments
     WHERE orderId = ? AND status = 'pending' AND accessCode IS NOT NULL ORDER BY created_at DESC LIMIT 5`, [orderId]);
  const results = await Promise.all(earlier.map(async ({ reference, recent }) => ({ recent, ...await settlePayment(reference) })));
  if (results.some(({ status }) => status === 'success' || status === 'duplicate')) throw new HttpError(409, 'This order is already paid');
  if (results.some(({ inProgress, recent }) => inProgress && recent)) {
    throw new HttpError(409, `Your last payment is still waiting for approval. Approve it on your phone, or try again in ${WAIT_MINUTES} minutes.`);
  }
};

export const startPayment = async ({ order, email, paymentMethod = order.paymentMethod }) => {
  if (order.paymentStatus === 'paid') throw new HttpError(409, 'This order is already paid');
  if (order.orderStatus === 'cancelled') throw new HttpError(409, 'This order was cancelled');
  if (!order.totalPesewas) throw new HttpError(409, 'This order cannot be paid online. Please place it again.');

  await checkEarlierPayments(order.id);
  await holdStock(order);
  if (paymentMethod !== order.paymentMethod) {
    await pool.execute("UPDATE orders SET paymentMethod = ? WHERE id = ? AND paymentStatus <> 'paid'", [paymentMethod, order.id]);
  }

  const reference = `AKP-${order.id}-${crypto.randomBytes(12).toString('hex')}`;
  // Saved before Paystack is called, so a payment can never exist that we do not know about.
  await pool.execute('INSERT INTO payments (reference, orderId, amountPesewas, currency) VALUES (?, ?, ?, ?)',
    [reference, order.id, order.totalPesewas, 'GHS']);
  const started = await paystack.initialize({
    email, amountPesewas: order.totalPesewas, reference, orderId: order.id,
    channels: CHANNELS[paymentMethod] ?? ['card', 'mobile_money'],
  });
  await pool.execute('UPDATE payments SET accessCode = ? WHERE reference = ?', [started.access_code, reference]);
  return { reference, accessCode: started.access_code };
};

export const findPayment = async (reference) => {
  const [rows] = await pool.execute(
    `SELECT p.reference, p.status, p.orderId, o.userId FROM payments p JOIN orders o ON o.id = p.orderId
     WHERE p.reference = ?`, [reference]);
  return rows[0] ?? null;
};

// Asks Paystack what happened, then updates the payment and order together.
// Safe to call any number of times, from the browser's check and from webhooks at once.
export const settlePayment = async (reference) => {
  const known = await findPayment(reference);
  if (!known) return { status: 'unknown' };
  if (['success', 'duplicate', 'mismatch'].includes(known.status)) return { status: known.status, orderId: known.orderId };

  const result = await paystack.verify(reference);

  let justPaid = false;
  const outcome = await withTransaction(async (db) => {
    // Locking the order makes simultaneous settlements of it wait for each other.
    const [[order]] = await db.execute('SELECT id, orderStatus, paymentStatus FROM orders WHERE id = ? FOR UPDATE', [known.orderId]);
    const [[payment]] = await db.execute('SELECT * FROM payments WHERE reference = ? FOR UPDATE', [reference]);
    if (['success', 'duplicate', 'mismatch'].includes(payment.status)) return { status: payment.status, orderId: order.id };

    const finish = async (status, audit) => {
      await db.execute('UPDATE payments SET status = ?, channel = ? WHERE reference = ?', [status, result.channel ?? null, reference]);
      if (audit) await recordAudit({ action: audit, targetType: 'order', targetId: order.id, details: { reference } }, db);
      return { status, orderId: order.id };
    };

    if (result.status === 'failed') return finish('failed');
    if (result.status !== 'success') return { status: 'pending', orderId: order.id, inProgress: IN_PROGRESS.includes(result.status) };
    if (result.reference !== reference || result.amount !== payment.amountPesewas || result.currency !== payment.currency) {
      return finish('mismatch', 'payment.mismatch');
    }
    // Paid twice: keep a record so the extra payment can be refunded.
    if (order.paymentStatus === 'paid') return finish('duplicate', 'payment.duplicate');

    await db.execute(
      `UPDATE orders SET paymentStatus = 'paid', paidAt = NOW(),
         orderStatus = IF(orderStatus = 'pending', 'processing', orderStatus) WHERE id = ?`, [order.id]);
    await syncStock(db, order.id);
    justPaid = true;
    return finish('success', order.orderStatus === 'cancelled' ? 'payment.success_on_cancelled_order' : 'payment.success');
  });
  // After the payment is saved, once per order. A problem with email never changes the payment.
  if (justPaid) sendOrderEmails(outcome.orderId);
  return outcome;
};
