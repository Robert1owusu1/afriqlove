// Google and Facebook login.
import crypto from 'crypto';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as FacebookStrategy } from 'passport-facebook';
import pool from './db.js';
import { env, isProduction, primaryFrontendUrl } from './env.js';
import { HttpError } from '../utils/httpError.js';

const STATE_COOKIE = 'oauth_state';
const stateCookie = { httpOnly: true, secure: isProduction, sameSite: 'lax', path: '/api/auth' };

// OAuth "state": a random value kept in a short-lived cookie and checked when the provider
// sends the visitor back, so nobody can finish a login that this browser did not start.
export const cookieStateStore = {
  store(req, meta, done) {
    const state = crypto.randomBytes(24).toString('hex');
    req.res.cookie(STATE_COOKIE, state, { ...stateCookie, maxAge: 10 * 60 * 1000 });
    done(null, state);
  },
  verify(req, state, done) {
    const expected = Buffer.from(req.cookies?.[STATE_COOKIE] ?? '');
    const received = Buffer.from(String(state ?? ''));
    req.res.clearCookie(STATE_COOKIE, stateCookie);
    const matches = expected.length > 0 && expected.length === received.length && crypto.timingSafeEqual(expected, received);
    done(null, matches, matches ? undefined : { message: 'Invalid login state' });
  },
};

const ID_COLUMN = { google: 'googleId', facebook: 'facebookId' };
const PASSWORD_DISABLED = 'OAUTH_NO_PASSWORD';

export const findOrCreateOAuthUser = async (provider, profile) => {
  const column = ID_COLUMN[provider];
  if (!column) throw new Error('Unknown provider');

  const [linked] = await pool.execute(`SELECT id, isActive FROM users WHERE ${column} = ?`, [profile.id]);
  if (linked[0]) return linked[0];

  const email = profile.emails?.[0]?.value?.trim().toLowerCase();
  // Google states whether it confirmed the address. Facebook does not, so it is never trusted.
  const confirmed = provider === 'google' && Boolean(email) &&
    [profile._json?.email_verified, profile.emails[0].verified].some((value) => value === true || value === 'true');

  if (email) {
    const [existing] = await pool.execute('SELECT id, isActive, isEmailVerified FROM users WHERE email = ?', [email]);
    if (existing[0]) {
      if (!confirmed) throw new HttpError(409, 'Log in with your password for this account');
      if (existing[0].isEmailVerified) {
        await pool.execute(`UPDATE users SET ${column} = ? WHERE id = ?`, [profile.id, existing[0].id]);
      } else {
        // Whoever made this account never proved they own the address, so their password and sessions stop working.
        await pool.execute(
          `UPDATE users SET ${column} = ?, isEmailVerified = 1, emailVerifiedAt = NOW(), password = ?,
             pendingEmail = NULL, emailCodeHash = NULL, tokenVersion = tokenVersion + 1 WHERE id = ?`,
          [profile.id, PASSWORD_DISABLED, existing[0].id]);
      }
      return existing[0];
    }
  }

  const [firstWord, ...otherWords] = (profile.displayName ?? '').split(' ');
  const [created] = await pool.execute(
    `INSERT INTO users (firstName, lastName, email, ${column}, password, isEmailVerified, profile_picture, role, isActive)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'customer', 1)`,
    [
      (profile.name?.givenName || firstWord || 'Customer').slice(0, 50),
      (profile.name?.familyName || otherWords.join(' ')).slice(0, 50),
      email ?? `${provider}_${profile.id}@oauth.invalid`,
      profile.id, PASSWORD_DISABLED, confirmed ? 1 : 0, profile.photos?.[0]?.value?.slice(0, 500) ?? null,
    ]);
  return { id: created.insertId, isActive: 1 };
};

// The provider must return to the address the visitor started from, or the state cookie is not sent.
const callbackUrl = (provider) => `${env.OAUTH_CALLBACK_URL ?? primaryFrontendUrl}/api/auth/${provider}/callback`;
const handler = (provider) => (accessToken, refreshToken, profile, done) =>
  findOrCreateOAuthUser(provider, profile).then((user) => done(null, user), done);

export const enabledProviders = {
  google: Boolean(env.GOOGLE_CLIENT_ID),
  facebook: Boolean(env.FACEBOOK_APP_ID),
};

export const configurePassport = () => {
  if (enabledProviders.google) {
    passport.use(new GoogleStrategy({
      clientID: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET,
      callbackURL: callbackUrl('google'), store: cookieStateStore,
    }, handler('google')));
  }
  if (enabledProviders.facebook) {
    passport.use(new FacebookStrategy({
      clientID: env.FACEBOOK_APP_ID, clientSecret: env.FACEBOOK_APP_SECRET, enableProof: true,
      callbackURL: callbackUrl('facebook'), profileFields: ['id', 'emails', 'name', 'displayName', 'photos'],
      store: cookieStateStore,
    }, handler('facebook')));
  }
};
