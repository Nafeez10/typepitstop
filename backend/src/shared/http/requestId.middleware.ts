import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      rawBody?: string;
    }
  }
}

export const requestIdMiddleware = (
  request: Request,
  response: Response,
  next: NextFunction,
): void => {
  const incomingHeader = request.header('x-request-id');
  const requestId =
    incomingHeader && incomingHeader.trim().length > 0 && incomingHeader.length <= 128
      ? incomingHeader.trim()
      : crypto.randomUUID();

  request.requestId = requestId;
  response.setHeader('X-Request-Id', requestId);
  next();
};

