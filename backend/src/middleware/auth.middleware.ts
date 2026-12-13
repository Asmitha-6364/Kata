import { UserRole } from '@prisma/client';
import { NextFunction, Request, RequestHandler, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/app-error';
import { TokenService } from '../modules/auth/token';
import { toSafeUser, UsersRepository } from '../modules/users/users.repository';

function extractBearerToken(req: Request): string | null {
  const authHeader = req.header('authorization');
  if (!authHeader) return null;

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    return null;
  }

  return parts[1];
}

/**
 * Verifies the Bearer JWT, loads the corresponding user, and attaches a SafeUser to req.user.
 */
export function authenticate(
  tokenService: TokenService,
  usersRepository: UsersRepository,
): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = extractBearerToken(req);
      if (!token) {
        throw new UnauthorizedError('Authentication token is missing');
      }

      const payload = tokenService.verifyAccessToken(token);
      const user = await usersRepository.findById(payload.sub);
      if (!user) {
        throw new UnauthorizedError('Invalid authentication token');
      }

      req.user = toSafeUser(user);
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Restricts route access to authenticated users holding one of the allowed roles.
 */
export function authorizeRoles(...allowedRoles: UserRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('Insufficient permissions to access this resource'));
      return;
    }

    next();
  };
}

export const requireAdmin = authorizeRoles('ADMIN');
