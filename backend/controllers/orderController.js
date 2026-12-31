import crypto from 'crypto';
import Order, { pesewasToCedis } from '../models/orderModel.js';
import { withTransaction } from '../config/db.js';
import Review from '../models/reviewModel.js';
import { priceOrder } from '../services/pricing.js';
import { recordAudit } from '../services/audit.js';
import { sendStatusEmail } from '../services/orderEmails.js';
import { syncStock } from '../services/stock.js';
import { HttpError } from '../utils/httpError.js';
import { isOrderToken, orderToken } from '../utils/orderToken.js';

// Orders that belong to someone else look the same as orders that do not exist.
// Customers open their own orders. A guest order opens with the token that was given to the guest.
export const mayOpenOrder = ({ id, userId }, req) =>
  (userId === null ? isOrderToken(id, req.get('x-order-token')) : userId === req.user?.id);

export const findOwnedOrder = async (id, req) => {
  if (!req.user && !req.get('x-order-token')) throw new HttpError(401, 'Please log in');
  const order = await Order.findById(id);
  if (!order || !mayOpenOrder(order, req)) throw new HttpError(404, 'Order not found');
  return order;
};

// What the customer may see, with the cloth they already reviewed.
const forCustomer = async (orders) => {
  const reviews = await Review.forOrders(orders.map((order) => order.id));
  return orders.map((order) => {
    const shown = { ...order, reviewed: reviews.filter((review) => review.orderId === order.id).map((review) => review.productId) };
    delete shown.missing;
    return shown;
  });
};

// Prices for display before ordering. The order is priced again when it is placed.
export const quoteOrder = async (req, res) => {
  const quote = await priceOrder(req.valid.body.items, req.valid.body);
  res.json({
    items: quote.items,
    subtotal: pesewasToCedis(quote.subtotalPesewas),
    discount: pesewasToCedis(quote.discountPesewas),
    discountCode: quote.discountCode,
    discountProblem: quote.discountProblem,
    // null: the fee depends on the region, which was not sent, and is not in the total yet.
    shipping: quote.shippingPesewas === null ? null : pesewasToCedis(quote.shippingPesewas),
    tax: pesewasToCedis(quote.taxPesewas),
    total: pesewasToCedis(quote.totalPesewas),
    currency: quote.currency,
    taxPercent: quote.taxPercent,
  });
};

export const createOrder = async (req, res) => {
  const { items, shippingAddress, billingAddress, paymentMethod, discountCode } = req.valid.body;
  const quote = await priceOrder(items, { region: shippingAddress.region, discountCode });
  if (quote.discountProblem) throw new HttpError(409, quote.discountProblem);
  const order = await Order.create({
    userId: req.user?.id ?? null,
    orderNumber: `ORD-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    quote,
    shippingAddress,
    billingAddress: billingAddress ?? shippingAddress,
    paymentMethod,
  });
  const [shown] = await forCustomer([order]);
  res.status(201).json(order.guest ? { ...shown, token: orderToken(order.id) } : shown);
};

// For a guest who lost the link: the order number and the email together open the order.
export const findGuestOrder = async (req, res) => {
  const order = await Order.findByNumber(req.valid.body.orderNumber);
  if (!order?.guest || order.shippingAddress.email !== req.valid.body.email) {
    throw new HttpError(404, 'No order matches this number and email. If you have an account, sign in to see your orders.');
  }
  res.json({ id: order.id, token: orderToken(order.id) });
};

export const reviewItem = async (req, res) => {
  const order = await findOwnedOrder(req.valid.params.id, req);
  const { productId, rating, text } = req.valid.body;
  if (order.orderStatus !== 'delivered' || order.paymentStatus !== 'paid') throw new HttpError(409, 'You can review a cloth after it is delivered');
  if (!order.items.some((item) => item.product === productId)) throw new HttpError(400, 'This cloth is not in the order');
  const { firstName, lastName } = order.shippingAddress;
  const name = [firstName, lastName && `${[...lastName][0]}.`].filter(Boolean).join(' ');
  if (!await Review.create({ productId, orderId: order.id, name, rating, text })) throw new HttpError(409, 'You have already reviewed this cloth');
  res.status(201).json({ message: 'Thank you. The shop will read your review and then show it.' });
};

export const getMyOrders = async (req, res) => res.json(await forCustomer(await Order.findByUserId(req.user.id)));

export const getOrderById = async (req, res) => {
  const { id } = req.valid.params;
  if (req.user?.role !== 'admin') return res.json((await forCustomer([await findOwnedOrder(id, req)]))[0]);
  const order = await Order.findById(id);
  if (!order) throw new HttpError(404, 'Order not found');
  res.json(order);
};

// ---- Admin ----

export const getOrders = async (req, res) => res.json(await Order.findAll(req.valid.query));

const setStatus = async (req, orderStatus, note) => {
  const { id } = req.valid.params;
  const order = await Order.findById(id);
  if (!order) throw new HttpError(404, 'Order not found');
  await withTransaction(async (db) => {
    await Order.updateStatus(db, id, orderStatus);
    await syncStock(db, id);
    await recordAudit({
      actorId: req.user.id, action: 'order.status_changed', targetType: 'order', targetId: id,
      details: { from: order.orderStatus, to: orderStatus },
    }, db);
  });
  // The customer hears about it once, and only when something really changed.
  if (order.orderStatus !== orderStatus) sendStatusEmail(id, note);
  return Order.findById(id);
};

export const updateOrder = async (req, res) =>
  res.json({ message: 'Order updated successfully', order: await setStatus(req, req.valid.body.orderStatus, req.valid.body.note) });

export const updateOrderToDelivered = async (req, res) =>
  res.json({ message: 'Order marked as delivered', order: await setStatus(req, 'delivered') });

// Orders are financial records, so "delete" cancels an unpaid order and refuses for a paid one.
export const deleteOrder = async (req, res) => {
  const order = await Order.findById(req.valid.params.id);
  if (!order) throw new HttpError(404, 'Order not found');
  if (order.paymentStatus === 'paid') throw new HttpError(409, 'Paid orders cannot be removed');
  await setStatus(req, 'cancelled');
  res.json({ message: 'Order cancelled' });
};

export const getOrderStatistics = async (req, res) => {
  const stats = await Order.getStatistics();
  const ratio = (value) => (stats.totalOrders > 0 ? Number((value / stats.totalOrders).toFixed(2)) : 0);
  res.json({ ...stats, avgOrderValue: ratio(stats.totalRevenue), conversionRate: ratio(stats.deliveredOrders * 100) });
};

export const getSalesAnalytics = async (req, res) => res.json(await Order.salesByPeriod(req.valid.query));

export const getTopProducts = async (req, res) => {
  const totals = new Map();
  for (const item of (await Order.activeOrderItems()).flat()) {
    const productId = item.product ?? item.productId ?? item.id;
    const entry = totals.get(productId) ?? { productId, name: item.name ?? item.title ?? 'Unknown product', quantity: 0, revenue: 0 };
    const quantity = Number(item.qty ?? item.quantity) || 1;
    entry.quantity += quantity;
    entry.revenue += (Number(item.price) || 0) * quantity;
    totals.set(productId, entry);
  }
  res.json([...totals.values()].sort((a, b) => b.revenue - a.revenue).slice(0, req.valid.query.limit));
};
