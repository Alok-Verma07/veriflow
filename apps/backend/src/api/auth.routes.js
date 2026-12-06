import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { ErrorCode, Role, validateLoginRequest, validateRegisterRequest } from '@ao/shared';
import { User } from '../models/index.js';
import { optionalAuth, requireAuth, signToken } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { HttpError } from '../middleware/error.middleware.js';

const BCRYPT_ROUNDS = 12;

export function authRoutes(config) {
  const router = Router();
  const tokenOpts = { secret: config.jwtSecret, expiresIn: config.jwtExpiresIn };

  /**
   * Register. The very first account becomes ADMIN (bootstrap).
   * After that: an Admin may create users with any role; anyone else gets
   * TESTER, and only when ALLOW_PUBLIC_REGISTRATION=true.
   */
  router.post('/register', optionalAuth(config.jwtSecret), validateBody(validateRegisterRequest), async (req, res) => {
    const email = req.body.email.trim().toLowerCase();
    const isAdminCaller = req.user?.role === Role.ADMIN;
    const isFirstUser = (await User.estimatedDocumentCount()) === 0;

    let role;
    if (isFirstUser) role = Role.ADMIN;
    else if (isAdminCaller) role = req.body.role ?? Role.TESTER;
    else if (config.allowPublicRegistration) role = Role.TESTER;
    else throw new HttpError(403, ErrorCode.FORBIDDEN, 'Only an Admin can create accounts');

    if (await User.exists({ email })) throw new HttpError(409, ErrorCode.CONFLICT, 'Email already registered');

    const passwordHash = await bcrypt.hash(req.body.password, BCRYPT_ROUNDS);
    const name = typeof req.body.name === 'string' && req.body.name.trim() ? req.body.name.trim() : email.split('@')[0];
    const user = await User.create({ name, email, passwordHash, role });
    res.status(201).json({ token: signToken(user, tokenOpts), user: user.toJSON() });
  });

  router.post('/login', validateBody(validateLoginRequest), async (req, res) => {
    const email = req.body.email.trim().toLowerCase();
    const user = await User.findOne({ email }).select('+passwordHash');
    const ok = user && (await bcrypt.compare(req.body.password, user.passwordHash));
    if (!ok) throw new HttpError(401, ErrorCode.UNAUTHORIZED, 'Invalid email or password');
    res.json({ token: signToken(user, tokenOpts), user: user.toJSON() });
  });

  router.get('/me', requireAuth(config.jwtSecret), async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) throw new HttpError(401, ErrorCode.UNAUTHORIZED, 'User no longer exists');
    res.json({ user: user.toJSON() });
  });

  return router;
}
