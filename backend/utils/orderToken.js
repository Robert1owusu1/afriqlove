// Lets a guest open their own order without an account. The token is worked out from the server's secret,
// so it can go into every email about the order and nothing extra has to be stored.
import crypto from 'crypto';
import { env } from '../config/env.js';

export const orderToken = (orderId) =>
  crypto.createHmac('sha256', env.JWT_SECRET).update(`guest-order:${orderId}`).digest('hex');

export const isOrderToken = (orderId, token) => {
  const given = Buffer.from(String(token ?? ''));
  const expected = Buffer.from(orderToken(orderId));
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
};
