import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { PASSWORD, startApp } from './helpers/setup.js';

let app;
before(async () => { app = await startApp('auth'); });
after(() => app.stop());

const lastCode = () => /otp-code">(\d{6})</.exec(app.emails.at(-1).html)[1];
const wrong = (code) => (code === '000000' ? '111111' : '000000');
const settle = () => new Promise((resolve) => setTimeout(resolve, 100));
const signUp = async (email) => {
  await app.restart();
  const api = app.client();
  const response = await api.post('/api/users', { firstName: '<b>Ama</b>', lastName: 'M', email, password: PASSWORD });
  assert.equal(response.status, 201, response.text);
  await settle();
  return { api, id: response.json.id, response };
};

test('the login token exists only in an httpOnly cookie', async () => {
  const { response } = await signUp('cookie@example.com');
  const cookie = response.setCookies.find((value) => value.startsWith('session='));
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.ok(!response.text.includes(cookie.split(/[=;]/)[1]));
  assert.doesNotMatch(response.text, /token|password|hash/i);
});

test('passwords are hashed at full strength outside tests', async () => {
  const { bcryptRounds } = await import('../models/usersModel.js');
  assert.deepEqual(['production', 'development', undefined].map(bcryptRounds), [12, 12, 12]);
});

test('the sign-in page is told which social logins work, and nothing else', async () => {
  const { status, json } = await app.client().get('/api/auth/providers');
  assert.equal(status, 200);
  assert.deepEqual(json, { google: true, facebook: false });
});

test('emails carry the shop name and phone number', async () => {
  await signUp('brand@example.com');
  const { subject, html, text } = app.emails.at(-1);
  for (const part of [subject, html, text]) assert.match(part, /Afriqlove Kente Palace/);
  for (const part of [html, text]) assert.match(part, /0592197442/);
});

test('names are escaped in emails', async () => {
  await signUp('escape@example.com');
  assert.match(app.emails.at(-1).html, /&lt;b&gt;Ama/);
  assert.doesNotMatch(app.emails.at(-1).html, /<b>Ama/);
});

test('logout clears the cookie with the options it was set with', async () => {
  const { user, api } = await app.createUser();
  const attributes = (cookies) => cookies.find((value) => value.startsWith('session=')).split('; ').slice(1).filter((part) => !/^(Max-Age|Expires)/.test(part)).sort();
  const login = await api.post('/api/users/auth', { email: user.email, password: PASSWORD });
  const logout = await api.post('/api/users/logout');
  assert.deepEqual(attributes(logout.setCookies), attributes(login.setCookies));
  assert.equal((await api.get('/api/users/profile')).status, 401);
});

test('email codes are hashed, single use and limited, and a new code does not reset the limit', async () => {
  const { api, id } = await signUp('codes@example.com');
  const code = lastCode();
  const [[row]] = await app.pool.query('SELECT * FROM users WHERE id = ?', [id]);
  assert.ok(!Object.values(row).some((value) => String(value) === code));
  for (let i = 0; i < 4; i += 1) assert.equal((await api.post('/api/users/verify-email', { otp: wrong(code) })).status, 400);
  assert.equal((await api.post('/api/users/resend-otp')).status, 200);
  await settle();
  const second = lastCode();
  await api.post('/api/users/verify-email', { otp: wrong(second) }); // fifth wrong try
  assert.equal((await api.post('/api/users/verify-email', { otp: second })).status, 400); // correct, but too late
  assert.equal((await api.post('/api/users/resend-otp')).status, 429);
  await app.restart();
  assert.equal((await api.post('/api/users/resend-otp')).status, 429); // the limit survives a server restart

  const other = await signUp('codes2@example.com');
  const good = lastCode();
  assert.equal((await other.api.post('/api/users/verify-email', { otp: good })).status, 200);
  assert.equal((await other.api.post('/api/users/verify-email', { otp: good })).status, 400);
});

test('parallel guesses cannot pass the code limit, and expired codes fail', async () => {
  const { id } = await signUp('parallel@example.com');
  const code = lastCode();
  await Promise.all(Array(20).fill().map(() => app.User.verifyEmailCode(id, wrong(code))));
  assert.equal(await app.User.verifyEmailCode(id, code), null);
  const expired = await signUp('expired@example.com');
  await app.pool.query('UPDATE users SET emailCodeExpires = DATE_SUB(NOW(), INTERVAL 1 SECOND) WHERE id = ?', [expired.id]);
  assert.equal(await app.User.verifyEmailCode(expired.id, lastCode()), null);
});

test('login is limited by account across addresses, and by address across accounts', async () => {
  const { user } = await app.createUser();
  await app.restart();
  for (let i = 0; i < 5; i += 1) {
    assert.equal((await app.client().post('/api/users/auth', { email: user.email, password: 'wrong' })).status, 401);
  }
  assert.equal((await app.client().post('/api/users/auth', { email: user.email.toUpperCase(), password: PASSWORD })).status, 429);
  const sameAddress = app.client();
  const statuses = [];
  for (let i = 0; i < 21; i += 1) statuses.push((await sameAddress.post('/api/users/auth', { email: `nobody${i}@example.com`, password: 'x' })).status);
  assert.deepEqual([statuses[19], statuses[20]], [401, 429]);
});

test('password reset hides whether an account exists, works once and ends all sessions', async () => {
  const { user, api } = await app.createUser();
  const { user: inactive } = await app.createUser();
  await app.pool.query('UPDATE users SET isActive = 0 WHERE id = ?', [inactive.id]);
  const answers = [];
  for (const email of ['missing@example.com', inactive.email, user.email]) answers.push(await app.client().post('/api/users/forgot-password', { email }));
  assert.equal(new Set(answers.map((answer) => `${answer.status}${answer.text}`)).size, 1);
  await settle();
  const token = /reset-password\/([a-f0-9]{64})/.exec(app.emails.at(-1).html)[1];
  const change = { password: 'Another-pass-1', confirmPassword: 'Another-pass-1' };
  assert.equal((await app.client().post(`/api/users/reset-password/${token}`, change)).status, 200);
  assert.equal((await app.client().post(`/api/users/reset-password/${token}`, change)).status, 400);
  assert.equal((await api.get('/api/users/profile')).status, 401);
  assert.equal((await app.client().post('/api/users/auth', { email: user.email, password: PASSWORD })).status, 401);
  assert.equal((await app.client().post('/api/users/auth', { email: user.email, password: change.password })).status, 200);
});

test('changing a password needs the current one and signs out other devices', async () => {
  const { user, api } = await app.createUser();
  const other = app.client();
  await other.post('/api/users/auth', { email: user.email, password: PASSWORD });
  assert.equal((await api.put('/api/users/password', { newPassword: 'Another-pass-1' })).status, 400);
  assert.equal((await api.put('/api/users/password', { currentPassword: 'wrong', newPassword: 'Another-pass-1' })).status, 403);
  assert.equal((await api.put('/api/users/password', { currentPassword: PASSWORD, newPassword: 'Another-pass-1' })).status, 200);
  assert.equal((await api.get('/api/users/profile')).status, 200);
  assert.equal((await other.get('/api/users/profile')).status, 401);
});

test('a new email needs the password and only takes effect once confirmed', async () => {
  const { user, api } = await app.createUser();
  assert.equal((await api.put('/api/users/email', { currentPassword: 'wrong', newEmail: 'new@example.com' })).status, 403);
  assert.equal((await api.put('/api/users/email', { currentPassword: PASSWORD, newEmail: 'New@example.com' })).status, 200);
  await settle();
  assert.equal(app.emails.at(-1).to, 'new@example.com');
  assert.equal((await api.get('/api/users/profile')).json.email, user.email);
  const oldLink = await app.User.createResetToken(user.id);
  assert.equal((await api.post('/api/users/verify-email', { otp: lastCode() })).status, 200);
  assert.equal((await api.get('/api/users/profile')).json.email, 'new@example.com');
  assert.equal(await app.User.findByResetToken(oldLink), null); // links sent to the old address stop working
  await settle();
  assert.equal(app.emails.at(-1).to, user.email); // the old address is told
});

test('OAuth uses state and links only confirmed emails', async () => {
  const start = await app.client().get('/api/auth/google');
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  assert.ok(start.setCookies.some((value) => value.startsWith(`oauth_state=${state}`) && /HttpOnly/.test(value)));
  const forged = await app.client().get(`/api/auth/google/callback?code=abc&state=${state}`);
  assert.equal(forged.headers.get('location'), 'https://shop.test/oauth/callback?error=google_failed');
  assert.ok(!forged.setCookies.some((value) => value.startsWith('session=')));

  const { cookieStateStore, findOrCreateOAuthUser } = await import('../config/passPort.js');
  const check = (cookie, given) => new Promise((resolve) => {
    cookieStateStore.verify({ cookies: { oauth_state: cookie }, res: { clearCookie() {} } }, given, (error, ok) => resolve(ok));
  });
  assert.deepEqual([await check('abc', 'abc'), await check('abc', 'abd'), await check(undefined, ''), await check('', undefined)], [true, false, false, false]);

  const { user } = await app.createUser();
  const profile = (verified) => ({ id: `g-${user.id}`, emails: [{ value: user.email, verified }], displayName: 'A B', _json: {} });
  await assert.rejects(findOrCreateOAuthUser('google', profile(false)), /password/);
  await assert.rejects(findOrCreateOAuthUser('facebook', profile(true)), /password/);
  assert.equal((await findOrCreateOAuthUser('google', profile(true))).id, user.id);

  // Someone registers a victim's address first: when the real owner arrives, that password stops working.
  const squatter = await signUp('victim@example.com');
  await findOrCreateOAuthUser('google', { id: 'victim', emails: [{ value: 'victim@example.com', verified: true }], _json: {} });
  assert.equal((await squatter.api.get('/api/users/profile')).status, 401);
  assert.equal((await app.client().post('/api/users/auth', { email: 'victim@example.com', password: PASSWORD })).status, 401);
});

test('resetting a password removes a social login made by someone who never proved the address', async () => {
  const { findOrCreateOAuthUser } = await import('../config/passPort.js');
  const attacker = { id: 'attacker', emails: [{ value: 'owner@example.com' }], displayName: 'Bad Actor' };
  const { id } = await findOrCreateOAuthUser('facebook', attacker);
  const token = await app.User.createResetToken(id);
  assert.ok(await app.User.resetPassword(token, 'Another-pass-1'));
  await assert.rejects(findOrCreateOAuthUser('facebook', attacker), /password/);

  // A confirmed Google login survives a password reset.
  const google = { id: 'real', emails: [{ value: 'real@example.com', verified: true }], displayName: 'Real Owner' };
  const real = await findOrCreateOAuthUser('google', google);
  assert.ok(await app.User.resetPassword(await app.User.createResetToken(real.id), 'Another-pass-1'));
  assert.equal((await findOrCreateOAuthUser('google', google)).id, real.id);
});

test('nothing secret or personal is logged', async (t) => {
  const lines = [];
  for (const method of ['log', 'warn', 'error', 'info']) t.mock.method(console, method, (...args) => lines.push(args.join(' ')));
  const { api } = await signUp('quiet@example.com');
  await api.post('/api/users/auth', { email: 'quiet@example.com', password: PASSWORD });
  await app.client().post('/api/users/forgot-password', { email: 'quiet@example.com' });
  await settle();
  assert.deepEqual(lines, []);
});
