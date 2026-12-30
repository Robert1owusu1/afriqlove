// Validates environment variables once, at startup. There are no fallback
// secrets: the server refuses to start when something required is missing.
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const PLACEHOLDER = /<|>|change[-_ ]?me|your[-_ ]|placeholder|example-secret|xxxx/i;

const optional = z
  .string()
  .optional()
  .transform((value) => (value && value.trim() !== '' ? value.trim() : undefined));

const required = z.string().trim().min(1, 'is required');
const secret = required
  .min(32, 'must be at least 32 characters (use: openssl rand -hex 48)')
  .refine((value) => !PLACEHOLDER.test(value), 'is still a placeholder');

const isOrigin = (value) => {
  try {
    return new URL(value).origin === value && !PLACEHOLDER.test(value);
  } catch {
    return false;
  }
};

export const isLocalDatabase = (host) => ['localhost', '127.0.0.1', '::1'].includes(host);

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),

    DB_HOST: required,
    DB_USER: required,
    DB_PASSWORD: required,
    DB_NAME: required,
    DB_PORT: z.coerce.number().int().default(3306),
    DB_SSL: z.enum(['true', 'false', '']).default('false').transform((v) => v === 'true'),
    RUN_MIGRATIONS: z.enum(['true', 'false', '']).default('false').transform((v) => v === 'true'),

    JWT_SECRET: secret,

    // Comma-separated list of exact origins. The first is used in links.
    FRONTEND_URL: required
      .transform((value) => value.split(',').map((origin) => origin.trim()).filter(Boolean))
      .refine((origins) => origins.length > 0 && origins.every(isOrigin),
        'must be exact origins such as https://your-shop.vercel.app, without a trailing slash'),

    // Proxies in front of this server: 1 for Render, 2 when Vercel forwards /api to it.
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),

    PAYSTACK_SECRET_KEY: optional,
    EMAIL_SERVICE: optional,
    EMAIL_USER: optional,
    EMAIL_PASSWORD: optional,
    EMAIL_FROM: optional,
    OAUTH_CALLBACK_URL: optional,
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    FACEBOOK_APP_ID: optional,
    FACEBOOK_APP_SECRET: optional,
    R2_ENDPOINT: optional,
    R2_BUCKET: optional,
    R2_ACCESS_KEY_ID: optional,
    R2_SECRET_ACCESS_KEY: optional,
    OTP_EXPIRY_MINUTES: z.coerce.number().int().min(1).max(30).default(10),
    MAX_OTP_ATTEMPTS: z.coerce.number().int().min(1).max(10).default(5),
  })
  .superRefine((env, ctx) => {
    const fail = (path, message) => ctx.addIssue({ code: 'custom', path: [path], message });

    if (env.PAYSTACK_SECRET_KEY && !/^sk_(test|live)_[A-Za-z0-9]{10,}$/.test(env.PAYSTACK_SECRET_KEY)) {
      fail('PAYSTACK_SECRET_KEY', 'is not a Paystack secret key');
    }
    if (env.NODE_ENV !== 'production' && env.PAYSTACK_SECRET_KEY?.startsWith('sk_live_')) {
      fail('PAYSTACK_SECRET_KEY', 'must be a test key outside production');
    }
    if (env.NODE_ENV === 'production') {
      if (!env.DB_SSL && !isLocalDatabase(env.DB_HOST)) fail('DB_SSL', 'must be true for a database on another computer');
      if (!env.PAYSTACK_SECRET_KEY) fail('PAYSTACK_SECRET_KEY', 'is required in production');
      if (!env.FRONTEND_URL.every((origin) => origin.startsWith('https://'))) {
        fail('FRONTEND_URL', 'must use https in production');
      }
    }
    for (const [id, key] of [
      ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
      ['FACEBOOK_APP_ID', 'FACEBOOK_APP_SECRET'],
      ['EMAIL_USER', 'EMAIL_PASSWORD'],
    ]) {
      if (Boolean(env[id]) !== Boolean(env[key])) fail(key, `must be set together with ${id}`);
    }
    const r2 = ['R2_ENDPOINT', 'R2_BUCKET', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY'];
    if (r2.some((name) => env[name])) {
      r2.filter((name) => !env[name]).forEach((name) => fail(name, 'must be set together with the other R2_ settings'));
    }
    if (env.R2_ENDPOINT && !/^https:\/\/[a-z0-9]+(\.(eu|fedramp))?\.r2\.cloudflarestorage\.com$/.test(env.R2_ENDPOINT)) {
      fail('R2_ENDPOINT', 'must be the S3 API address without the bucket name, such as https://ACCOUNT_ID.r2.cloudflarestorage.com');
    }
    if (env.R2_BUCKET && !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(env.R2_BUCKET)) fail('R2_BUCKET', 'is not a bucket name');
    // Customers must see an address that belongs to the shop, so there is no made-up default.
    if (env.EMAIL_USER && !env.EMAIL_FROM) fail('EMAIL_FROM', 'is required when EMAIL_USER is set');
    if (env.EMAIL_FROM && !/^(?:[^<>\r\n]*<[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+>|[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+)$/.test(env.EMAIL_FROM)) {
      fail('EMAIL_FROM', 'must be an email address, or a name and address such as Shop <shop@your-domain>');
    }
  });

// Returns { env } or { errors }. Error text names variables, never their values.
export const parseEnv = (source) => {
  const result = schema.safeParse(source);
  if (result.success) return { env: Object.freeze(result.data) };
  return {
    errors: result.error.issues.map((issue) => {
      const missing = source[issue.path[0]] === undefined;
      return `${issue.path[0]} ${missing ? 'is required' : issue.message}`;
    }),
  };
};

const parsed = parseEnv(process.env);
if (parsed.errors) {
  console.error('Refusing to start. Fix these environment variables:');
  parsed.errors.forEach((line) => console.error(`  - ${line}`));
  process.exit(1);
}

export const env = parsed.env;
export const isProduction = env.NODE_ENV === 'production';
export const primaryFrontendUrl = env.FRONTEND_URL[0];
