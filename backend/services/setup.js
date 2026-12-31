// What the shop still needs before it can sell. Only says whether a setting is there, never what it is.
import sharp from 'sharp';
import pool from '../config/db.js';
import { env, isProduction } from '../config/env.js';
import Setting from '../models/settingModel.js';
import { sendTestEmail } from '../utils/emailService.js';
import { HttpError } from '../utils/httpError.js';
import { deleteImage, readImage, saveImage, usesR2 } from './storage.js';

const paymentMode = (key) => (!key ? 'off' : key.startsWith('sk_live_') ? 'live' : 'test');

export const setupReport = async () => {
  const [settings, [[products]], [[orders]]] = await Promise.all([
    Setting.getAll(),
    pool.query("SELECT COUNT(*) AS total, COALESCE(SUM(img IS NULL OR img = ''), 0) AS noPhoto FROM product"),
    pool.query("SELECT EXISTS (SELECT 1 FROM orders WHERE paymentStatus = 'paid') AS paid"),
  ]);
  return {
    photos: usesR2 || !isProduction,
    payments: paymentMode(env.PAYSTACK_SECRET_KEY),
    email: Boolean(env.EMAIL_USER),
    shopEmail: settings.admin_email || '',
    delivery: Boolean(settings.delivery_fees),
    taxRate: settings.tax_rate ?? 10,
    products: Number(products.total),
    productsWithoutPhoto: Number(products.noPhoto),
    paidOrder: Boolean(orders.paid),
  };
};

// Saves a small picture, reads it back and removes it, exactly as a real photo would be.
export const testPhotos = async () => {
  const filename = `setup-test-${Date.now()}.webp`;
  const picture = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#ED8900' } }).webp().toBuffer();
  await saveImage('products', filename, picture);
  try {
    const saved = await readImage('products', filename);
    if (!saved?.equals(picture)) throw new HttpError(502, 'The photo was saved but could not be read back. Check the storage settings.');
  } finally {
    await deleteImage('products', filename);
  }
};

export const testEmail = async () => {
  if (!env.EMAIL_USER) throw new HttpError(503, 'Email is not set up yet.');
  const to = (await Setting.getAll()).admin_email || env.EMAIL_USER;
  try {
    await sendTestEmail(to);
  } catch (error) {
    console.error(`Test email failed: ${error.code ?? error.name}`);
    throw new HttpError(502, error.code === 'EAUTH'
      ? 'The email account refused the password. With Gmail, use an app password, not your normal one.'
      : 'The email was not sent. Check the email settings.');
  }
  return to;
};
