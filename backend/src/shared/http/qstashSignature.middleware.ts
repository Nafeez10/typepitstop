import { Receiver } from '@upstash/qstash';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { AuthError } from '../domain/AppError';

export const createQstashSignatureMiddleware = () => {
  const hasSigningKeys =
    env.QSTASH_CURRENT_SIGNING_KEY.length > 0 && env.QSTASH_NEXT_SIGNING_KEY.length > 0;

  const receiver = hasSigningKeys
    ? new Receiver({
        currentSigningKey: env.QSTASH_CURRENT_SIGNING_KEY,
        nextSigningKey: env.QSTASH_NEXT_SIGNING_KEY,
      })
    : null;

  return async (request: Request, _response: Response, next: NextFunction): Promise<void> => {
    try {
      if (!receiver) {
        throw new AuthError('QStash webhook receiver is not configured', 'QSTASH_NOT_CONFIGURED');
      }

      const signature = request.header('upstash-signature');
      if (!signature) {
        throw new AuthError('Missing Upstash-Signature header', 'INVALID_QSTASH_SIGNATURE');
      }

      const bodyText =
        typeof request.rawBody === 'string' ? request.rawBody : JSON.stringify(request.body ?? {});

      const isValid = await receiver.verify({
        signature,
        body: bodyText,
      });

      if (!isValid) {
        throw new AuthError('Invalid QStash signature', 'INVALID_QSTASH_SIGNATURE');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
