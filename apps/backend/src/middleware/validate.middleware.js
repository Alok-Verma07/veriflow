import { badRequest } from './error.middleware.js';

/** Wraps a shared-contract validator (returns [{ field, message }]) as middleware. */
export const validateBody = (validator) => (req, res, next) => {
  const errors = validator(req.body ?? {});
  if (errors.length) return next(badRequest('Validation failed', errors));
  next();
};

/** Rejects ids that are not 24-char hex ObjectIds before they reach Mongo. */
export const validateObjectIdParams = (...names) => (req, res, next) => {
  for (const name of names) {
    if (!/^[a-f\d]{24}$/i.test(req.params[name] ?? '')) {
      return next(badRequest('Validation failed', [{ field: name, message: `${name} is not a valid id` }]));
    }
  }
  next();
};
