import { HttpError } from '../utils/httpError.js';

// validate({ body, params, query }): parsed values are placed on req.valid.
export const validate = (schemas) => (req, res, next) => {
  req.valid = {};
  for (const [part, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
      return next(new HttpError(400, details[0].message, details));
    }
    req.valid[part] = result.data;
  }
  next();
};
