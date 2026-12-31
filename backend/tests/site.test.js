import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';

const root = new URL('../../', import.meta.url);

test('the website policy blocks inline and unknown scripts and allows only Paystack frames', async () => {
  const { headers } = JSON.parse(await readFile(new URL('vercel.json', root), 'utf8'));
  const policy = headers[0].headers.find(({ key }) => key === 'Content-Security-Policy').value;
  assert.match(policy, /script-src 'self';/);
  assert.match(policy, /frame-src https:\/\/checkout\.paystack\.com;/);
  assert.match(policy, /frame-ancestors 'none'/);
  const html = await readFile(new URL('index.html', root), 'utf8');
  for (const [tag] of html.matchAll(/<script[^>]*>/g)) assert.match(tag, /src="\//, tag);
});

test('old addresses of the website send shoppers to the one that can take orders', async () => {
  const { redirects: [redirect] } = JSON.parse(await readFile(new URL('vercel.json', root), 'utf8'));
  const host = new RegExp(`^${redirect.has[0].value}$`);
  for (const old of ['ecom-itcu.vercel.app', 'ecom-wie3.vercel.app', 'ecom-wie3-abc123-owner.vercel.app']) assert.match(old, host);
  for (const other of ['afriqlovekente.vercel.app', 'localhost']) assert.doesNotMatch(other, host); // no endless redirect
  const source = new RegExp(`^${redirect.source}$`);
  assert.equal('/product/30001'.replace(source, redirect.destination), 'https://afriqlovekente.vercel.app/product/30001');
  assert.doesNotMatch('/api/payments/paystack-webhook', source);
});

test('only link previews are sent to the preview page; people and Google get the website', async () => {
  const { rewrites } = JSON.parse(await readFile(new URL('vercel.json', root), 'utf8'));
  const index = rewrites.findIndex(({ has }) => has);
  assert.ok(index < rewrites.findIndex(({ destination }) => destination === '/index.html'));
  const robot = new RegExp(`^${rewrites[index].has[0].value}$`);
  for (const agent of ['WhatsApp/2.24.1 A', 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'Mozilla/5.0 (compatible; TelegramBot 1.0)']) assert.match(agent, robot);
  for (const agent of ['Mozilla/5.0 (Linux; Android 14) Chrome/130.0 Mobile Safari/537.36', 'Mozilla/5.0 (iPhone) [FBAN/FBIOS;FBAV/480]', 'Mozilla/5.0 (compatible; Googlebot/2.1)']) assert.doesNotMatch(agent, robot);
});

test('the website never stores login details or logs them', async () => {
  const folder = new URL('src/', root);
  for (const file of (await readdir(folder, { recursive: true })).filter((name) => /\.jsx?$/.test(name))) {
    const source = await readFile(new URL(file, folder), 'utf8');
    assert.doesNotMatch(source, /console\.log|setItem\(['"](userInfo|token)|Authorization|userInfo\.token/, file);
  }
});
