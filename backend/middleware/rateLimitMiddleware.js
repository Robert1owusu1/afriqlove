// Limits by IP address and, where someone could spread guesses over many addresses, by account too.
// Counts are kept in memory, which is right for one server. Use a shared store before running several.
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

const MINUTE = 60 * 1000;
const limiter = (minutes, limit, options = {}) => rateLimit({
  windowMs: minutes * MINUTE,
  limit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ message: 'Too many attempts. Please try again later.' }),
  ...options,
});
const byEmail = (req) => `email:${String(req.body?.email ?? '').trim().toLowerCase().slice(0, 255)}`;
const byUser = (req) => (req.user ? `user:${req.user.id}` : ipKeyGenerator(req.ip));

// A new set per app, so tests do not share counts.
export const createLimiters = () => ({
  api: limiter(15, 600),
  login: [
    limiter(15, 20, { skipSuccessfulRequests: true }),
    limiter(15, 5, { skipSuccessfulRequests: true, keyGenerator: byEmail }),
  ],
  register: limiter(60, 10),
  passwordReset: [limiter(60, 10), limiter(60, 3, { keyGenerator: byEmail })],
  resetToken: limiter(60, 20),
  emailCode: limiter(15, 10, { keyGenerator: byUser }),
  credentials: limiter(15, 5, { keyGenerator: byUser, skipSuccessfulRequests: true }),
  oauth: limiter(15, 30),
  orders: limiter(1, 10, { keyGenerator: byUser }),
  // Phones on one mobile network can share an address, so guests get more room.
  payments: limiter(15, (req) => (req.user ? 30 : 120), { keyGenerator: byUser }),
  findOrder: limiter(15, 10),
  reviews: limiter(60, 30),
  visits: limiter(15, 600),
  problems: limiter(60, 30),
  uploads: limiter(60, 20, { keyGenerator: byUser }),
  productPhotos: limiter(60, 300, { keyGenerator: byUser }),
});
