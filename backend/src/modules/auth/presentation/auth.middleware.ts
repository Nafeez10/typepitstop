import type { NextFunction, Request, Response } from 'express';
import { AuthError } from '../../../shared/domain/AppError';
import type { ITokenProvider } from '../domain/ports/auth.ports';

export interface AuthenticatedUserContext {
  userId: string;
  username: string;
}

declare global {
  namespace Express {
    interface Request {
      authenticatedUser?: AuthenticatedUserContext;
    }
  }
}

export const extractBearerToken = (request: Request): string | null => {
  const authorizationHeader = request.header('authorization');
  if (!authorizationHeader) {
    return null;
  }

  const bearerPrefix = 'Bearer ';
  if (!authorizationHeader.startsWith(bearerPrefix)) {
    return null;
  }

  const token = authorizationHeader.slice(bearerPrefix.length).trim();
  return token.length > 0 ? token : null;
};

export const createRequireAuthMiddleware = (tokenProvider: ITokenProvider) => {
  return (request: Request, _response: Response, next: NextFunction): void => {
    try {
      const bearerToken = extractBearerToken(request);
      if (!bearerToken) {
        throw new AuthError('Missing Bearer access token', 'MISSING_ACCESS_TOKEN');
      }

      const claims = tokenProvider.verifyAccessToken(bearerToken);
      request.authenticatedUser = {
        userId: claims.sub,
        username: claims.username,
      };
      next();
    } catch (error) {
      next(error);
    }
  };
};

