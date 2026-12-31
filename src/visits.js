// Counts visits for the shop's own admin page: no cookies, names or addresses.
// A random number stands for this visit and is forgotten when the tab closes.
const KNOWN = [['whatsapp', /whatsapp|wa\.me/], ['instagram', /instagram/], ['tiktok', /tiktok/], ['facebook', /facebook|fb\.com/], ['google', /google\./]];

// referrer is the page the visitor came from. A link such as ?from=instagram says it more surely.
export const sourceOf = (referrer, search, ownHost) => {
  const from = (new URLSearchParams(search).get('from') ?? '').toLowerCase();
  if (KNOWN.some(([name]) => name === from)) return from;
  try {
    const { hostname } = new URL(referrer);
    if (hostname === ownHost) return 'direct';
    return KNOWN.find(([, pattern]) => pattern.test(hostname))?.[0] ?? 'other';
  } catch {
    return 'direct';
  }
};

const newVisit = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
const readVisit = () => {
  try {
    const saved = sessionStorage.getItem('visit') ?? newVisit();
    sessionStorage.setItem('visit', saved);
    return saved;
  } catch {
    return newVisit();
  }
};

let visit = null;
let counting = null; // null until we know who is signed in, so the shop's own visits are never counted
const sent = new Set();
let waiting = [];

const send = (body) => fetch('/api/report/visit', {
  method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
}).catch(() => {}); // a missing count must never disturb a customer

export const countStep = (step, productId) => {
  if (counting === null) waiting.push([step, productId]);
  if (!counting) return;
  const key = `${step} ${productId ?? ''}`;
  if (sent.has(key)) return;
  sent.add(key);
  visit ??= readVisit();
  send({ visit, step, ...(productId && { productId: Number(productId) }), ...(step === 'visit' && { source: sourceOf(document.referrer, window.location.search, window.location.hostname) }) });
};

export const startCounting = (isAdmin) => {
  counting = !isAdmin;
  const steps = waiting;
  waiting = [];
  if (counting) steps.forEach(([step, productId]) => countStep(step, productId));
};
