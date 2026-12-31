// Tells the customer and the shop about a paid order.
import Order from '../models/orderModel.js';
import Setting from '../models/settingModel.js';
import { env } from '../config/env.js';
import { sendOrderAlert, sendOrderReceipt, sendOrderUpdate } from '../utils/emailService.js';

const quietly = (name, sending) =>
  sending.catch((error) => console.error(`Could not send ${name} email: ${error.code ?? error.name}`));

// Tells the customer that the order moved on. note is an optional message from the shop.
export const sendStatusEmail = (orderId, note) => quietly('order update', (async () => {
  const order = await Order.findById(orderId);
  await sendOrderUpdate(order.shippingAddress.email ?? order.email, order, note);
})());

// The alert goes to the shop email from the admin settings, or to the address the shop sends from.
export const sendOrderEmails = (orderId) => quietly('order', (async () => {
  const [order, settings] = await Promise.all([Order.findById(orderId), Setting.getAll()]);
  const shop = settings.admin_email || env.EMAIL_USER;
  await Promise.all([
    order.orderStatus !== 'cancelled' && quietly('receipt', sendOrderReceipt(order.shippingAddress.email ?? order.email, order)),
    shop && quietly('order alert', sendOrderAlert(shop, order)),
  ]);
})());
