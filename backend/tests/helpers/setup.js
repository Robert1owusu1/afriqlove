// Starts the real app against a temporary database. Only Paystack and email are faked.
// Needs TEST_DB_USER, which may create databases. It only touches ecom_*_test databases.
import crypto from 'node:crypto';
import { mock } from 'node:test';
import mysql from 'mysql2/promise';

const server = {
  host: process.env.TEST_DB_HOST ?? '127.0.0.1',
  port: Number(process.env.TEST_DB_PORT ?? 3306),
  user: process.env.TEST_DB_USER,
  password: process.env.TEST_DB_PASSWORD,
  allowPublicKeyRetrieval: true, // a throwaway local database
};

export const ORIGIN = 'https://shop.test';
export const PAYSTACK_KEY = `sk_test_${crypto.randomBytes(16).toString('hex')}`;
export const PASSWORD = "Str0ng;pass'--DROP"; // the old text filter rejected passwords like this

export const createDatabase = async (name) => {
  if (!server.user || !server.password) throw new Error('Set TEST_DB_USER and TEST_DB_PASSWORD');
  const database = `ecom_${name}_test`;
  const connection = await mysql.createConnection({ ...server, multipleStatements: true });
  await connection.query(`DROP DATABASE IF EXISTS ${database}; CREATE DATABASE ${database} CHARACTER SET utf8mb4; USE ${database}`);
  Object.assign(process.env, {
    NODE_ENV: 'test', DB_HOST: server.host, DB_PORT: String(server.port), DB_USER: server.user,
    DB_PASSWORD: server.password, DB_NAME: database, DB_SSL: 'false', RUN_MIGRATIONS: 'false',
    JWT_SECRET: crypto.randomBytes(48).toString('hex'), FRONTEND_URL: ORIGIN, PAYSTACK_SECRET_KEY: PAYSTACK_KEY,
    GOOGLE_CLIENT_ID: 'test-client', GOOGLE_CLIENT_SECRET: 'test-value', FACEBOOK_APP_ID: '', FACEBOOK_APP_SECRET: '',
    EMAIL_USER: '', EMAIL_PASSWORD: '', OAUTH_CALLBACK_URL: '',
    R2_ENDPOINT: '', R2_BUCKET: '', R2_ACCESS_KEY_ID: '', R2_SECRET_ACCESS_KEY: '', TRUST_PROXY_HOPS: '1', OTP_EXPIRY_MINUTES: '10', MAX_OTP_ATTEMPTS: '5',
  });
  return { database, connection };
};

export const startApp = async (name) => {
  const { database, connection } = await createDatabase(name);
  const { migrate } = await import('../../migrations/index.js');
  await migrate();
  const { default: pool } = await import('../../config/db.js');
  const { createApp } = await import('../../app.js');
  const { setTransport } = await import('../../utils/emailService.js');
  const { default: User } = await import('../../models/usersModel.js');
  const { paystack } = await import('../../services/paystack.js');

  const emails = [];
  setTransport({ sendMail: async (message) => { emails.push(message); return { messageId: 'test' }; } });

  // Paystack: records what we asked for, and answers with what each test sets.
  const answers = new Map();
  mock.method(paystack, 'initialize', async ({ reference }) => ({ access_code: `code-${reference}` }));
  mock.method(paystack, 'verify', async (reference) => answers.get(reference) ?? { status: 'abandoned', reference });

  const listen = () => new Promise((resolve) => {
    const instance = createApp().listen(0, '127.0.0.1', () => resolve(instance));
  });
  let http = await listen();

  let nextIp = 1;
  const client = (ip = `10.0.${Math.floor(nextIp / 250)}.${(nextIp++ % 250) + 1}`) => {
    let cookie = '';
    const call = async (method, path, body, { headers = {}, raw } = {}) => {
      const response = await fetch(`http://127.0.0.1:${http.address().port}${path}`, {
        method, redirect: 'manual',
        headers: {
          origin: ORIGIN, 'x-forwarded-for': ip, ...(cookie && { cookie }),
          ...(body !== undefined && !(body instanceof FormData) && { 'content-type': 'application/json' }), ...headers,
        },
        body: raw ?? (body === undefined || body instanceof FormData ? body : JSON.stringify(body)),
      });
      const setCookies = response.headers.getSetCookie();
      const session = setCookies.find((value) => value.startsWith('session='));
      if (session) cookie = session.split(';')[0];
      const text = await response.text();
      let json = null;
      try { json = JSON.parse(text); } catch { /* not JSON */ }
      return { status: response.status, json, text, headers: response.headers, setCookies };
    };
    return {
      get: (path, options) => call('GET', path, undefined, options),
      post: (path, body, options) => call('POST', path, body, options),
      put: (path, body, options) => call('PUT', path, body, options),
      delete: (path, options) => call('DELETE', path, undefined, options),
      get cookie() { return cookie; },
      set cookie(value) { cookie = value; },
    };
  };

  let counter = 0;
  const createUser = async (role = 'customer') => {
    counter += 1;
    const user = await User.create({
      firstName: role, lastName: 'Test', email: `${role}${counter}@example.com`, password: PASSWORD, role, isEmailVerified: true,
    });
    const api = client();
    const login = await api.post('/api/users/auth', { email: user.email, password: PASSWORD });
    if (login.status !== 200) throw new Error(`Test login failed: ${login.status}`);
    return { user, api };
  };

  const createProduct = async (fields = {}) => {
    const product = { title: 'Kente Tee', img: '/uploads/products/a.png', price: '25.50', category: 'Tees', sizes: '["S","M"]', colors: '[]', ...fields };
    const [result] = await pool.query('INSERT INTO product SET ?', [product]);
    return result.insertId;
  };

  const stop = async () => {
    http.closeAllConnections();
    await new Promise((resolve) => http.close(resolve));
    await pool.end();
    await connection.query(`DROP DATABASE ${database}`);
    await connection.end();
  };

  // A new app has empty rate-limit counts.
  const restart = async () => {
    http.closeAllConnections();
    await new Promise((resolve) => http.close(resolve));
    http = await listen();
  };

  return { pool, client, createUser, createProduct, emails, answers, paystack, stop, restart, User };
};

export const address = {
  firstName: 'Ama', lastName: "O'Brien", email: 'ama@example.com', phone: '024 123 4567',
  address: '12/4 Oxford St; Flat "B" & Co', city: 'Accra', region: 'Greater Accra', postalCode: '', country: 'Ghana',
};
