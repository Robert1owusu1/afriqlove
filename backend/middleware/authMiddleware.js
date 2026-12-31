import User from '../models/usersModel.js';
import { readSession } from '../utils/session.js';
import { HttpError } from '../utils/httpError.js';

// Role and status are read from the database each time, never trusted from the token.
const signedIn = async (req) => {
  const session = readSession(req);
  const user = session && (await User.findSession(session.id));
  return user && user.isActive && user.tokenVersion === session.v ? user : null;
};

export const protect = async (req, res, next) => {
  req.user = await signedIn(req);
  if (!req.user) throw new HttpError(401, 'Please log in');
  next();
};

// For pages that guests may use too. req.user stays null for them.
export const knowUser = async (req, res, next) => {
  req.user = await signedIn(req);
  next();
};

export const admin = (req, res, next) => {
  if (req.user?.role !== 'admin') throw new HttpError(403, 'Not allowed');
  next();
};
