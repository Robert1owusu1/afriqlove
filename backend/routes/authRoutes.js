import express from 'express';
import passport from 'passport';
import { enabledProviders } from '../config/passPort.js';
import { primaryFrontendUrl } from '../config/env.js';
import User from '../models/usersModel.js';
import { startSession } from '../utils/session.js';

const SCOPES = { google: ['profile', 'email'], facebook: ['email', 'public_profile'] };

export default (limiters) => {
  const router = express.Router();
  // Lets the sign-in page show only the buttons that work. Says yes or no, nothing secret.
  router.get('/providers', (req, res) => res.json(enabledProviders));
  router.use(limiters.oauth);

  for (const [provider, scope] of Object.entries(SCOPES)) {
    const failed = `${primaryFrontendUrl}/oauth/callback?error=${provider}_failed`;
    const requireEnabled = (req, res, next) => (enabledProviders[provider] ? next() : res.redirect(failed));

    router.get(`/${provider}`, requireEnabled, passport.authenticate(provider, { scope, session: false }));

    router.get(`/${provider}/callback`, requireEnabled, (req, res, next) => {
      passport.authenticate(provider, { session: false }, async (error, account) => {
        try {
          const user = !error && account && (await User.findSession(account.id));
          if (!user || !user.isActive) return res.redirect(failed);
          // Only the httpOnly cookie carries the login. Nothing about the user goes in the address.
          startSession(res, user);
          res.redirect(`${primaryFrontendUrl}/oauth/callback?success=true`);
        } catch (failure) {
          next(failure);
        }
      })(req, res, next);
    });
  }
  return router;
};
