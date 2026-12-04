import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/db.js';
import { AppError } from './errorHandler.js';

/**
 * Verifies the JWT stored strictly in an httpOnly cookie (never localStorage).
 */
export async function authenticate(req, _res, next) {
  try {
    const token = req.cookies?.[env.cookieName];
    if (!token) {
      throw new AppError('Authentication required. Please log in.', 401);
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        isActive: true,
        studentProfile: {
          select: {
            id: true,
            rollNumber: true,
            branch: true,
            year: true,
            gender: true,
            qrToken: true,
          },
        },
      },
    });

    if (!user || !user.isActive) {
      throw new AppError('User account is inactive or no longer exists.', 401);
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new AppError('Invalid or expired session. Please log in again.', 401));
    }
    next(err);
  }
}

/**
 * Role-based access control guard.
 * Usage: router.get('/admin-only', authenticate, authorizeRoles('ADMIN', 'WARDEN'), handler)
 */
export function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(`Access denied. Required role: ${allowedRoles.join(' or ')}.`, 403)
      );
    }
    next();
  };
}
