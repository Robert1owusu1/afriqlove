import crypto from 'crypto';
import multer from 'multer';
import { reportProblem } from '../services/problems.js';
import { HttpError } from '../utils/httpError.js';

export const notFound = (req, res, next) => next(new HttpError(404, 'Not found'));

// Express only treats a function with four parameters as an error handler.
// Clients get a safe message; the details stay in the server log.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return res.end();

  const place = `${req.method} ${req.baseUrl}${req.route?.path ?? ''}`;
  if (err instanceof HttpError) {
    if (err.status >= 500) reportProblem({ source: 'server', message: err.message, place });
    return res.status(err.status).json({ message: err.message, ...(err.details && { errors: err.details }) });
  }
  if (err instanceof multer.MulterError) {
    const tooLarge = err.code === 'LIMIT_FILE_SIZE';
    return res.status(tooLarge ? 413 : 400).json({ message: tooLarge ? 'File too large' : 'Invalid upload' });
  }
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request too large' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON' });

  const id = crypto.randomUUID();
  // Database errors can quote submitted values, so only the code is logged for them.
  console.error(`[error ${id}] ${place}`, err.sqlState ? `database error ${err.code}` : err.stack);
  reportProblem({ source: 'server', message: err.sqlState ? `Database error ${err.code}` : `${err.name}: ${err.message}`, place });
  return res.status(500).json({ message: 'Something went wrong. Please try again.', errorId: id });
};
