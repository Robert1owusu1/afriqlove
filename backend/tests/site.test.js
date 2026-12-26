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

test('the website never stores login details or logs them', async () => {
  const folder = new URL('src/', root);
  for (const file of (await readdir(folder, { recursive: true })).filter((name) => /\.jsx?$/.test(name))) {
    const source = await readFile(new URL(file, folder), 'utf8');
    assert.doesNotMatch(source, /console\.log|setItem\(['"](userInfo|token)|Authorization|userInfo\.token/, file);
  }
});
