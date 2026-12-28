// These pages are steps of signing in, so they are never the place to go afterwards.
const STEPS = /^\/(login|register|verify-email|forgot-password|reset-password|oauth)(?=[/?#]|$)/;

// Where to go after signing in. Only a page of this shop is accepted, so a link cannot send people elsewhere.
export const safeRedirect = (target, fallback = '/') =>
  (typeof target === 'string' && /^\/(?![/\\])[^\s\\]*$/.test(target) && !STEPS.test(target) ? target : fallback);

export const withRedirect = (page, target) => (target && target !== '/' ? `${page}?redirect=${encodeURIComponent(target)}` : page);
