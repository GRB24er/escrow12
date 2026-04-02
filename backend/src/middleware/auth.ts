import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthRequest, AuthUser, UserRole } from '../types';
import { UnauthorizedError, ForbiddenError } from '../utils/errors';
import { redis } from '../config/redis';
import { logger } from '../utils/logger';

export function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    next(new UnauthorizedError('Authentication token required'));
    return;
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as AuthUser & { jti?: string };

    // Check if token is blacklisted (logout)
    redis.get(`blacklist:${token}`).then((blacklisted) => {
      if (blacklisted) {
        next(new UnauthorizedError('Token has been revoked'));
        return;
      }
      req.user = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
        isVerified: decoded.isVerified,
        kycStatus: decoded.kycStatus,
      };
      next();
    }).catch((err) => {
      logger.error('Redis error during auth', { error: err.message });
      // Fail open only in development, fail closed in production
      if (process.env.NODE_ENV === 'production') {
        next(new UnauthorizedError('Authentication service unavailable'));
      } else {
        req.user = decoded;
        next();
      }
    });
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      next(new UnauthorizedError('Token has expired'));
    } else if (err instanceof jwt.JsonWebTokenError) {
      next(new UnauthorizedError('Invalid token'));
    } else {
      next(new UnauthorizedError());
    }
  }
}

export function authorize(...roles: UserRole[]) {
  return (req: AuthRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new ForbiddenError('Insufficient permissions'));
      return;
    }
    next();
  };
}

export function requireVerifiedEmail(req: AuthRequest, _res: Response, next: NextFunction): void {
  if (!req.user?.isVerified) {
    next(new ForbiddenError('Email verification required'));
    return;
  }
  next();
}

export function requireKyc(req: AuthRequest, _res: Response, next: NextFunction): void {
  if (req.user?.kycStatus !== 'verified') {
    next(new ForbiddenError('KYC verification required for this action'));
    return;
  }
  next();
}
