import jwt from 'jsonwebtoken';
import { ErrorCode, Role } from '@ao/shared';
import { HttpError } from './error.middleware.js';

const ALGORITHM = 'HS256';

export function signToken(user, { secret, expiresIn }) {
  return jwt.sign({ sub: String(user._id ?? user.id), email: user.email, role: user.role }, secret, {
    algorithm: ALGORITHM,
    expiresIn,
  });
}

function readToken(req) {
  const header = req.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
}

function verify(token, secret) {
  const claims = jwt.verify(token, secret, { algorithms: [ALGORITHM] });
  if (!Object.values(Role).includes(claims.role)) throw new Error('bad role claim');
  return { id: claims.sub, email: claims.email, role: claims.role };
}

/** Stateless JWT check: sets req.user = { id, email, role } or responds 401. */
export const requireAuth = (secret) => (req, res, next) => {
  const token = readToken(req);
  if (!token) return next(new HttpError(401, ErrorCode.UNAUTHORIZED, 'Missing bearer token'));
  try {
    req.user = verify(token, secret);
    next();
  } catch {
    next(new HttpError(401, ErrorCode.UNAUTHORIZED, 'Invalid or expired token'));
  }
};

/** Sets req.user when a valid token is present, otherwise continues anonymously. */
export const optionalAuth = (secret) => (req, res, next) => {
  const token = readToken(req);
  if (token) {
    try {
      req.user = verify(token, secret);
    } catch {
      return next(new HttpError(401, ErrorCode.UNAUTHORIZED, 'Invalid or expired token'));
    }
  }
  next();
};

/** Must run after requireAuth. */
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return next(new HttpError(401, ErrorCode.UNAUTHORIZED, 'Authentication required'));
  if (!roles.includes(req.user.role)) {
    return next(new HttpError(403, ErrorCode.FORBIDDEN, `Requires role: ${roles.join(' or ')}`));
  }
  next();
};
