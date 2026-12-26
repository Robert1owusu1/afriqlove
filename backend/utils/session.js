// The login cookie. Setting and clearing use the same options, or browsers ignore the clear.
import jwt from 'jsonwebtoken';
import { env, isProduction } from '../config/env.js';

const HOUR = 60 * 60 * 1000;
const cookieOptions = { httpOnly: true, secure: isProduction, sameSite: 'lax', path: '/' };
// The __Host- prefix makes browsers refuse the cookie unless it is Secure and set by this exact host.
export const SESSION_COOKIE = isProduction ? '__Host-session' : 'session';

export const startSession = (res, user, rememberMe = false) => {
  const maxAge = rememberMe ? 7 * 24 * HOUR : 12 * HOUR;
  const token = jwt.sign({ id: user.id, v: user.tokenVersion }, env.JWT_SECRET, { algorithm: 'HS256', expiresIn: maxAge / 1000 });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge });
};

export const endSession = (res) => {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
  // The cookie name used before this change.
  res.clearCookie('jwt', { httpOnly: true, secure: isProduction, sameSite: isProduction ? 'none' : 'lax', path: '/' });
};

export const readSession = (req) => {
  try {
    return jwt.verify(req.cookies?.[SESSION_COOKIE] ?? '', env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
};
