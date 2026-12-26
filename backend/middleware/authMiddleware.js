import User from '../models/usersModel.js';
import { readSession } from '../utils/session.js';
import { HttpError } from '../utils/httpError.js';

// Role and status are read from the database each time, never trusted from the token.
export const protect = async (req, res, next) => {
  const session = readSession(req);
  const user = session && (await User.findSession(session.id));
  if (!user || !user.isActive || user.tokenVersion !== session.v) {
    throw new HttpError(401, 'Please log in');
  }
  req.user = user;
  next();
};

export const admin = (req, res, next) => {
  if (req.user?.role !== 'admin') throw new HttpError(403, 'Not allowed');
  next();
};
