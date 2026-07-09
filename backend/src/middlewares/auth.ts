import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../common/app-error.js';
import { env } from '../config/env.js';
import type { UserRole } from '../modules/auth/auth.types.js';

interface AccessClaims {
  sub: string;
  organizationId: string;
  email: string;
  roles: UserRole[];
}

export const requireAuth: RequestHandler = (request, response, next) => {
  const token = request.header('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return next(new AppError('Authentication required', 401, 'AUTH_REQUIRED'));
  try {
    const claims = jwt.verify(token, env.JWT_ACCESS_TOKEN_SECRET, {
      issuer: 'votemind-api',
      audience: 'votemind-web',
    }) as AccessClaims;
    response.locals.auth = { userId: claims.sub, organizationId: claims.organizationId, email: claims.email, roles: claims.roles };
    next();
  } catch {
    next(new AppError('Access token is invalid or expired', 401, 'INVALID_TOKEN'));
  }
};

export function requireRoles(...allowed: UserRole[]): RequestHandler {
  return (_request, response, next) => {
    const roles = (response.locals.auth?.roles ?? []) as UserRole[];
    if (!roles.some((role) => allowed.includes(role))) {
      return next(new AppError('You do not have permission for this action', 403, 'FORBIDDEN'));
    }
    next();
  };
}
