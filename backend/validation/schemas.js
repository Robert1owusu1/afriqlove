// One strict schema per endpoint. Unknown fields are rejected, not ignored.
import { z } from 'zod';

const text = (max) => z.string().trim().max(max);
const requiredText = (max) => text(max).min(1);
const email = z.string().trim().toLowerCase().max(255).pipe(z.email('Enter a valid email address'));
// bcrypt only reads the first 72 bytes, so longer passwords are refused rather than cut short.
const newPassword = z.string()
  .min(8, 'Password must be at least 8 characters')
  .refine((value) => Buffer.byteLength(value) <= 72, 'Password is too long');
const existingPassword = z.string().min(1).max(200);
const id = z.coerce.number().int().positive().max(2147483647);
const money = z.coerce.number().min(0).max(9999999).multipleOf(0.01);
const count = z.coerce.number().int().min(0).max(1000000);
const page = z.coerce.number().int().min(1).max(100000);

export const idParams = z.strictObject({ id });
export const noBody = z.strictObject({}).optional();

// Accounts
export const registerBody = z.strictObject({
  firstName: requiredText(50),
  lastName: text(50).default(''),
  email,
  password: newPassword,
});
export const loginBody = z.strictObject({
  email, password: existingPassword, rememberMe: z.boolean().default(false),
});
export const forgotPasswordBody = z.strictObject({ email });
export const resetTokenParams = z.strictObject({ token: z.string().regex(/^[a-f0-9]{64}$/, 'Invalid or expired reset token') });
export const resetPasswordBody = z.strictObject({ password: newPassword, confirmPassword: z.string() })
  .refine((body) => body.password === body.confirmPassword, 'Passwords do not match');
export const verifyEmailBody = z.strictObject({ otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code') });

// role, isActive, email and password are deliberately absent here.
export const profileBody = z.strictObject({
  firstName: requiredText(50),
  lastName: text(50),
  phone: text(20),
  address: text(255),
  city: text(100),
  state: text(100),
  zipCode: text(20),
  country: text(100),
}).partial().refine((body) => Object.keys(body).length > 0, 'Nothing to update');
export const changePasswordBody = z.strictObject({ currentPassword: existingPassword, newPassword });
export const changeEmailBody = z.strictObject({ currentPassword: existingPassword, newEmail: email });
export const adminUserBody = z.strictObject({ role: z.enum(['customer', 'admin']), isActive: z.boolean() })
  .partial().refine((body) => Object.keys(body).length > 0, 'Nothing to update');
export const usersQuery = z.strictObject({
  limit: z.coerce.number().int().min(1).max(500).default(100),
  offset: z.coerce.number().int().min(0).default(0),
  role: z.enum(['customer', 'admin']).optional(),
  isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
  search: text(100).optional(),
});

// Products
const imagePath = z.string().trim().max(500).refine(
  (value) => /^\/[\w][\w./-]*$/.test(value) ? !value.includes('..') : /^https:\/\/[^\s"'<>]+$/.test(value),
  'Image must be an uploaded image or an https address');
const productFields = {
  title: requiredText(255),
  img: imagePath,
  price: money.refine((value) => value > 0, 'Price must be more than 0'),
  category: requiredText(100),
  rating: z.coerce.number().min(0).max(5).nullable(),
  originalPrice: money.nullable(),
  basePrice: money.nullable(),
  color: text(100).nullable(),
  sizes: z.array(requiredText(50)).max(50),
  colors: z.array(requiredText(50)).max(50),
  printType: text(100).nullable(),
  material: text(100).nullable(),
  fabricType: text(100).nullable(),
  tag: text(100).nullable(),
  reviews: count,
  productionTime: count.nullable(),
  isCustomizable: z.boolean(),
  featured: z.boolean(),
};
export const createProductBody = z.strictObject(productFields)
  .partial().required({ title: true, img: true, price: true, category: true });
export const updateProductBody = z.strictObject(productFields)
  .partial().refine((body) => Object.keys(body).length > 0, 'Nothing to update');
export const productsQuery = z.strictObject({
  limit: z.coerce.number().int().min(1).max(500).optional(),
  offset: z.coerce.number().int().min(0).default(0),
  category: text(100).optional(),
  featured: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
  search: text(100).optional(),
  minPrice: money.optional(),
  maxPrice: money.optional(),
  includeCount: z.enum(['true', 'false']).optional(),
});
export const categoryParams = z.strictObject({ category: requiredText(100) });

// Orders: the browser sends what was chosen, never what it costs.
const address = z.strictObject({
  firstName: requiredText(100),
  lastName: requiredText(100),
  email,
  phone: z.string().trim().transform((value) => value.replace(/\s/g, ''))
    .pipe(z.string().regex(/^(\+233|0)\d{9}$/, 'Enter a valid Ghana phone number')),
  address: requiredText(255),
  city: requiredText(100),
  region: requiredText(100),
  postalCode: text(20).default(''),
  country: requiredText(100),
});
const orderItems = z.array(z.strictObject({
  productId: id,
  quantity: z.number().int().min(1).max(10000),
  size: text(50).nullable().default(null),
  color: text(50).nullable().default(null),
})).min(1, 'Your cart is empty').max(100);
export const quoteBody = z.strictObject({ items: orderItems });
export const createOrderBody = z.strictObject({
  items: orderItems,
  shippingAddress: address,
  billingAddress: address.optional(),
  paymentMethod: z.enum(['card', 'momo']),
});
export const updateOrderBody = z.strictObject({
  orderStatus: z.enum(['pending', 'processing', 'shipped', 'delivered', 'cancelled']),
});
export const ordersQuery = z.strictObject({
  page: page.default(1),
  limit: z.coerce.number().int().min(1).max(1000).default(10),
  status: z.enum(['pending', 'processing', 'shipped', 'delivered', 'cancelled']).optional(),
  paymentStatus: z.enum(['pending', 'paid', 'failed', 'refunded']).optional(),
  search: text(100).optional(),
  sortBy: z.enum(['created_at', 'totalAmount', 'orderStatus', 'id']).default('created_at'),
  sortOrder: z.enum(['ASC', 'DESC', 'asc', 'desc']).default('DESC').transform((value) => value.toUpperCase()),
});
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const analyticsQuery = z.strictObject({
  startDate: date.optional(), endDate: date.optional(), groupBy: z.enum(['day', 'week', 'month']).default('month'),
});
export const topProductsQuery = z.strictObject({ limit: z.coerce.number().int().min(1).max(100).default(10) });

// Payments
export const initializePaymentBody = z.strictObject({ orderId: id, paymentMethod: z.enum(['card', 'momo']).optional() });
export const verifyPaymentBody = z.strictObject({ reference: z.string().regex(/^[A-Za-z0-9.=-]{1,100}$/) });

// Settings
export const settingsBody = z.strictObject({
  siteName: text(100),
  email: z.union([z.literal(''), email]),
  currency: z.enum(['GHS', 'USD', 'EUR', 'GBP']),
  taxRate: z.number().min(0).max(100),
  shippingCost: money,
  notifications: z.boolean(),
  emailNotifications: z.boolean(),
  orderAlerts: z.boolean(),
  lowStockAlert: count,
  theme: z.enum(['light', 'dark']),
}).partial().refine((body) => Object.keys(body).length > 0, 'No settings provided');
export const settingParams = z.strictObject({ key: z.string().regex(/^[a-z_]{1,50}$/) });
