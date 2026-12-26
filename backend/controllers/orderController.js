import crypto from 'crypto';
import Order, { pesewasToCedis } from '../models/orderModel.js';
import { withTransaction } from '../config/db.js';
import { priceOrder } from '../services/pricing.js';
import { recordAudit } from '../services/audit.js';
import { HttpError } from '../utils/httpError.js';

// Orders that belong to someone else look the same as orders that do not exist.
export const findOwnedOrder = async (id, user) => {
  const order = await Order.findById(id);
  if (!order || order.userId !== user.id) throw new HttpError(404, 'Order not found');
  return order;
};

// Prices for display before ordering. The order is priced again when it is placed.
export const quoteOrder = async (req, res) => {
  const quote = await priceOrder(req.valid.body.items);
  res.json({
    items: quote.items,
    subtotal: pesewasToCedis(quote.subtotalPesewas),
    shipping: pesewasToCedis(quote.shippingPesewas),
    tax: pesewasToCedis(quote.taxPesewas),
    total: pesewasToCedis(quote.totalPesewas),
    currency: quote.currency,
    taxPercent: quote.taxPercent,
    freeShippingFrom: pesewasToCedis(quote.freeShippingFromPesewas),
  });
};

export const createOrder = async (req, res) => {
  const { items, shippingAddress, billingAddress, paymentMethod } = req.valid.body;
  const order = await Order.create({
    userId: req.user.id,
    orderNumber: `ORD-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    quote: await priceOrder(items),
    shippingAddress,
    billingAddress: billingAddress ?? shippingAddress,
    paymentMethod,
  });
  res.status(201).json(order);
};

export const getMyOrders = async (req, res) => res.json(await Order.findByUserId(req.user.id));

export const getOrderById = async (req, res) => {
  const { id } = req.valid.params;
  const order = req.user.role === 'admin' ? await Order.findById(id) : await findOwnedOrder(id, req.user);
  if (!order) throw new HttpError(404, 'Order not found');
  res.json(order);
};

// ---- Admin ----

export const getOrders = async (req, res) => res.json(await Order.findAll(req.valid.query));

const setStatus = async (req, orderStatus) => {
  const { id } = req.valid.params;
  const order = await Order.findById(id);
  if (!order) throw new HttpError(404, 'Order not found');
  await withTransaction(async (db) => {
    await Order.updateStatus(db, id, orderStatus);
    await recordAudit({
      actorId: req.user.id, action: 'order.status_changed', targetType: 'order', targetId: id,
      details: { from: order.orderStatus, to: orderStatus },
    }, db);
  });
  return Order.findById(id);
};

export const updateOrder = async (req, res) =>
  res.json({ message: 'Order updated successfully', order: await setStatus(req, req.valid.body.orderStatus) });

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
