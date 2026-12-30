// Every email the shop sends.
import nodemailer from 'nodemailer';
import { BRAND } from '../config/brand.js';
import { env, primaryFrontendUrl } from '../config/env.js';

let transporter = null;

// Tests replace the transport so no real email is sent.
export const setTransport = (transport) => { transporter = transport; };

const createTransporter = () => {
  if (!transporter) {
    if (!env.EMAIL_USER) throw Object.assign(new Error('Email is not set up'), { code: 'EMAIL_NOT_CONFIGURED' });
    transporter = nodemailer.createTransport({
      service: env.EMAIL_SERVICE ?? 'gmail',
      auth: { user: env.EMAIL_USER, pass: env.EMAIL_PASSWORD },
    });
  }
  return transporter;
};

// Names are typed by customers, so they are escaped before going into HTML.
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

const CONTACT_TEXT = `Call ${BRAND.phone} or message us on WhatsApp: ${BRAND.whatsappLink}`;
const button = (href, label) =>
  `<p style="margin:28px 0"><a href="${href}" style="display:inline-block;padding:14px 28px;background:#ED8900;color:#1A1611;text-decoration:none;border-radius:6px;font-weight:bold">${label}</a></p>`;

// One frame for every email: the name, what happened, and how to reach us.
const page = (title, body) => `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title></head>
<body style="margin:0;background:#FFFFFF;color:#1A1611;font-family:Arial,sans-serif;font-size:16px;line-height:1.6">
  <div style="max-width:560px;margin:0 auto;padding:24px 16px">
    <div style="border-bottom:6px solid #ED8900;padding-bottom:12px;font-family:Arial,sans-serif;font-size:24px">${BRAND.name}</div>
    <h1 style="font-family:Arial,sans-serif;font-size:28px;line-height:1.2;font-weight:bold">${title}</h1>
    ${body}
    <p style="border-top:1px solid #E9E2D5;margin-top:32px;padding-top:16px;color:#5F574B;font-size:14px">
      Need help? Call <a href="${BRAND.phoneLink}" style="color:#92400E">${BRAND.phone}</a> or
      <a href="${BRAND.whatsappLink}" style="color:#92400E">message us on WhatsApp</a>.<br>
      ${BRAND.name}, ${BRAND.location}
    </p>
  </div>
</body>
</html>`;

const send = (to, subject, html, text) => createTransporter().sendMail({
  // env.js refuses to start without EMAIL_FROM when email is on.
  from: env.EMAIL_FROM, to, subject, html, text: `${text}\n\n${CONTACT_TEXT}\n${BRAND.name}, ${BRAND.location}`,
});

export const sendOTPEmail = async (email, firstName, otp) => {
  await send(email, `Your code for ${BRAND.name}`, page('Confirm your email', `
    <p>Hello ${escapeHtml(firstName)},</p>
    <p>Enter this code to confirm your email address:</p>
    <p style="margin:24px 0;padding:18px;background:#FAF7F0;text-align:center;font-size:34px;font-weight:bold;letter-spacing:8px"><span class="otp-code">${otp}</span></p>
    <p>It works for ${env.OTP_EXPIRY_MINUTES} minutes. Do not share it with anyone. We will never ask you for it.</p>
    <p>If you did not ask for this code, you can ignore this email.</p>`),
  `Hello ${firstName},\n\nYour code is ${otp}. It works for ${env.OTP_EXPIRY_MINUTES} minutes. Do not share it with anyone.`);
  return true;
};

export const sendWelcomeEmail = async (email, firstName) => {
  await send(email, `Welcome to ${BRAND.name}`, page('Your email is confirmed', `
    <p>Hello ${escapeHtml(firstName)},</p>
    <p>Thank you for joining us. You can now order kente and follow your orders in your profile.</p>
    ${button(`${primaryFrontendUrl}/products`, 'Shop kente')}`),
  `Hello ${firstName},\n\nYour email is confirmed. Shop kente: ${primaryFrontendUrl}/products`);
};

export const sendPasswordResetEmail = async (email, firstName, resetToken) => {
  const resetUrl = `${primaryFrontendUrl}/reset-password/${resetToken}`;
  await send(email, `Choose a new password for ${BRAND.name}`, page('Choose a new password', `
    <p>Hello ${escapeHtml(firstName)},</p>
    <p>Someone asked to change the password of your account. If it was you, use this button:</p>
    ${button(resetUrl, 'Choose a new password')}
    <p style="font-size:14px;word-break:break-all">Or open this link: ${resetUrl}</p>
    <p>The link works for 1 hour. If you did not ask for it, ignore this email and your password will stay the same.</p>`),
  `Hello ${firstName},\n\nChoose a new password here: ${resetUrl}\n\nThe link works for 1 hour. If you did not ask for it, ignore this email.`);
  return true;
};

export const sendPasswordResetConfirmation = async (email, firstName) => {
  await send(email, 'Your password was changed', page('Your password was changed', `
    <p>Hello ${escapeHtml(firstName)},</p>
    <p>The password for ${escapeHtml(email)} was just changed. If this was not you, contact us straight away.</p>
    ${button(`${primaryFrontendUrl}/login`, 'Sign in')}`),
  `Hello ${firstName},\n\nThe password for ${email} was just changed. If this was not you, contact us straight away.`);
};

const money = (amount) => `GH₵ ${Number(amount).toFixed(2)}`;
const itemName = (item) => [`${item.qty} × ${item.name}`, item.selectedSize, item.selectedColor].filter(Boolean).join(', ');
const orderRows = (order) => [
  ...order.items.map((item) => [itemName(item), money((item.unitPesewas * item.qty) / 100)]),
  ['Delivery', Number(order.shippingCost) === 0 ? 'Free' : money(order.shippingCost)],
  ...(Number(order.tax) > 0 ? [['Tax', money(order.tax)]] : []),
  ['Total paid', money(order.totalAmount)],
];
const orderTable = (order) => `<table role="presentation" style="width:100%;border-collapse:collapse">${orderRows(order).map(([name, amount]) =>
  `<tr><td style="padding:8px 0;border-bottom:1px solid #E9E2D5">${escapeHtml(name)}</td><td style="padding:8px 0;border-bottom:1px solid #E9E2D5;text-align:right;white-space:nowrap">${amount}</td></tr>`).join('')}</table>`;
const orderText = (order) => orderRows(order).map(([name, amount]) => `${name}: ${amount}`).join('\n');
const deliverTo = ({ firstName, lastName, phone, address, city, region }) => [`${firstName} ${lastName}`, phone, address, city, region].filter(Boolean).join(', ');

export const sendOrderReceipt = async (email, order) => {
  const { shippingAddress: to } = order;
  await send(email, `We have your order ${order.orderNumber}`, page('Thank you. We have your order', `
    <p>Hello ${escapeHtml(to.firstName)},</p>
    <p>Your payment was received. Your order number is <strong>${escapeHtml(order.orderNumber)}</strong>.</p>
    ${orderTable(order)}
    <p><strong>Deliver to:</strong> ${escapeHtml(deliverTo(to))}</p>
    ${button(`${primaryFrontendUrl}/profile?section=orders`, 'See my orders')}`),
  `Hello ${to.firstName},\n\nYour payment was received. Your order number is ${order.orderNumber}.\n\n${orderText(order)}\n\nDeliver to: ${deliverTo(to)}\n\nSee your orders: ${primaryFrontendUrl}/profile?section=orders`);
};

// Tells the shop there is something to prepare.
export const sendOrderAlert = async (email, order) => {
  const { shippingAddress: to } = order;
  const warning = order.orderStatus === 'cancelled' ? 'This order was cancelled before the payment arrived. Contact the customer or refund it in Paystack.' : '';
  await send(email, `New paid order ${order.orderNumber}`, page('New paid order', `
    ${warning && `<p style="color:#A3231F;font-weight:bold">${warning}</p>`}
    <p>Order number <strong>${escapeHtml(order.orderNumber)}</strong></p>
    ${orderTable(order)}
    <p><strong>Deliver to:</strong> ${escapeHtml(deliverTo(to))}</p>
    ${button(`${primaryFrontendUrl}/admin`, 'Manage orders')}`),
  `${warning && `${warning}\n\n`}Order number ${order.orderNumber}\n\n${orderText(order)}\n\nDeliver to: ${deliverTo(to)}`);
};

// Goes to the old address when the account email changes.
export const sendEmailChangedNotice = async (email, firstName) => {
  await send(email, 'Your account email was changed', page('Your email address was changed', `
    <p>Hello ${escapeHtml(firstName)},</p>
    <p>The email address on your account was changed. If this was not you, contact us straight away.</p>`),
  `Hello ${firstName},\n\nThe email address on your account was changed. If this was not you, contact us straight away.`);
};
