import { AppError } from '../utils/errors.js';
import { verifyToken } from '../utils/token.js';
import { User } from '../models/User.js';
import { publicUser } from '../utils/publicUser.js';

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return next(new AppError('Authentication required', 401));
  }

  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.sub);

    if (!user) {
      return next(new AppError('Authentication required', 401));
    }

    req.user = publicUser(user);
    next();
  } catch (error) {
    next(new AppError('Invalid or expired token', 401));
  }
}

export async function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return next();
  }

  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.sub);
    if (user) {
      req.user = publicUser(user);
    }
  } catch {
    // Ignore invalid tokens on public routes.
  }

  next();
}
