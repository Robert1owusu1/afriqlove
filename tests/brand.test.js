// Fails if an old name or number comes back, or if the shop's own details change by accident.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { BRAND as emailBrand } from '../backend/config/brand.js';
import { BRAND, whatsappTo, whatsappWith } from '../src/brand.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const filesIn = async (folder, pattern) => (await readdir(new URL(folder, root), { recursive: true }))
  .filter((name) => pattern.test(name)).map((name) => `${folder}${name}`);
const websiteFiles = async () => ['index.html', ...await filesIn('src/', /\.(jsx?|css|html|svg)$/)];

test('the phone, WhatsApp, Instagram and TikTok details are the shop\'s own', () => {
  assert.deepEqual({ ...BRAND }, {
    name: 'Afriqlove Kente Palace',
    phone: '0592197442',
    phoneLink: 'tel:+233592197442',
    whatsappLink: 'https://wa.me/233592197442',
    instagramLink: 'https://www.instagram.com/afriqlovekente.palace',
    tiktokLink: 'https://www.tiktok.com/@afriqlovekente.palace',
    socialHandle: '@afriqlovekente.palace',
    location: 'Bonwire, Ashanti, Ghana',
    sells: 'Quality, authentic Bonwire kente. Premium, custom and ready-made, for all occasions.',
    currency: 'GH₵',
  });
  for (const [name, value] of Object.entries(emailBrand)) assert.equal(value, BRAND[name], `backend/config/brand.js ${name}`);
  assert.equal(whatsappWith('A & B'), 'https://wa.me/233592197442?text=A%20%26%20B');
  for (const phone of ['0241234567', '+233241234567']) assert.equal(whatsappTo(phone, 'Hi'), 'https://wa.me/233241234567?text=Hi');
});

test('no old name, number or filler text is left where a customer or admin could see it', async () => {
  const old = /branding.?house|shopsy|shirtify|lorem|noida|\+91|257\s?144\s?697|example\.com|t-?shirt|hoodie|apparel|nike|adidas|gucci/i;
  const backend = [...await filesIn('backend/', /^(?!node_modules|uploads|tests|coverage).*\.js$/)];
  for (const file of [...await websiteFiles(), ...backend]) {
    const found = old.exec(await read(file));
    assert.equal(found, null, `${file} contains "${found?.[0]}"`);
  }
});

test('phone numbers and social links are written only in the brand file', async () => {
  for (const file of await websiteFiles()) {
    if (file === 'src/brand.js') continue;
    assert.doesNotMatch(await read(file), /wa\.me|instagram\.com|tiktok\.com|0592197442|233592197442/, file);
  }
});

test('prices are never shown in dollars', async () => {
  for (const file of await websiteFiles()) assert.doesNotMatch(await read(file), /USD|en-US|>\s*\$\s*[{\d]|\$\d|\$\$\{/, file);
});

test('every link inside the shop leads to a page that exists', async () => {
  const routes = [...(await read('src/App.jsx')).matchAll(/path="([^"]+)"/g)].map(([, path]) => path).filter((path) => path !== '*');
  const exists = (path) => routes.some((route) => new RegExp(`^${route.replace(/:\w+/g, '[^/]+')}$`).test(path));
  assert.ok(routes.length > 15 && !exists('/search') && !exists('/allproducts'));
  let checked = 0;
  for (const file of await filesIn('src/', /\.jsx$/)) {
    const source = await read(file);
    for (const [, , path] of source.matchAll(/(?:\bto=\{?|\bto: |navigate\(|go\(|withRedirect\(|Navigate to=\{?|, )(["'`])(\/[^"'`?$]*)/g)) {
      checked += 1;
      assert.ok(exists(path.replace(/\/$/, '/x').replace(/^\/x$/, '/')), `${file} links to ${path}`);
    }
    assert.doesNotMatch(source, /href="#"/, file);
  }
  assert.ok(checked > 40, `only ${checked} links were checked`);
});

test('the browser never sends a price or a payment status', async () => {
  const checkout = await read('src/Pages/CheckoutPage/checkout.jsx');
  assert.match(checkout, /const body = \{ items, shippingAddress, paymentMethod: method, \.\.\.\(discountCode && \{ discountCode \}\) \};/);
  for (const file of await filesIn('src/slices/', /\.js$/)) assert.doesNotMatch(await read(file), /totalAmount|paymentStatus:|\bprice\b|\btotal\b/, file);
});
