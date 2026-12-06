import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError } from '../../../shared/domain/AppError';
import { isOriginAllowed } from '../../../shared/security/originMatcher';

export const createRequireCsrfMiddleware = (
  allowedOrigins: string[],
  allowDevPrivateOrigins = false,
) => {
  return (request: Request, _response: Response, next: NextFunction): void => {
    const csrfHeader = request.header('x-csrf-protection');
    if (csrfHeader !== '1') {
      next(new ForbiddenError('Missing required CSRF protection header', 'CSRF_CHECK_FAILED'));
      return;
    }

    const originHeader = request.header('origin');
    if (originHeader && !isOriginAllowed(originHeader, allowedOrigins, allowDevPrivateOrigins)) {
      next(new ForbiddenError('Request origin is not allowed', 'ORIGIN_NOT_ALLOWED'));
      return;
    }

    next();
  };
};

