import { authenticateToken } from '../services/authService.js';
import { ForbiddenError } from '../errors.js';

// Reads "Authorization: Bearer <token>" and puts the user on req.user
export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  req.user = await authenticateToken(scheme === 'Bearer' ? token : null);
  next();
}

// Use after requireAuth, e.g. requireRole('staff', 'admin')
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) throw new ForbiddenError();
    next();
  };
}

export const adminOnly = [requireAuth, requireRole('admin')];
export const staffOnly = [requireAuth, requireRole('staff', 'admin')];
export const customerOnly = [requireAuth, requireRole('customer')];
