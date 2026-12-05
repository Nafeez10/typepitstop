import { Router, type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import type { Redis } from 'ioredis';
import { createRateLimiter } from '../../../shared/infrastructure/rateLimiter';
import type { AuthController } from './auth.controller';

const asyncHandler =
  (handler: (request: Request, response: Response, next: NextFunction) => Promise<void>) =>
  (request: Request, response: Response, next: NextFunction): void => {
    void handler(request, response, next).catch(next);
  };

export interface AuthRouterMiddlewares {
  requireAuth: RequestHandler;
  requireCsrf: RequestHandler;
  resolveHttpIdentity: RequestHandler;
  verifyQstashSignature: RequestHandler;
  redisClient: Redis | null;
}

export const createAuthRouter = (
  controller: AuthController,
  middlewares: AuthRouterMiddlewares,
): Router => {
  const router = Router();

  const authIpLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    prefix: 'tp:rl:auth:ip:',
    redisClient: middlewares.redisClient,
  });

  const authEmailLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    prefix: 'tp:rl:auth:email:',
    redisClient: middlewares.redisClient,
    keyGenerator: (request: Request) => {
      const email =
        typeof request.body?.email === 'string'
          ? request.body.email.trim().toLowerCase()
          : 'no-email';
      return `${request.ip || 'unknown'}:${email}`;
    },
  });

  router.post('/register', authIpLimiter, authEmailLimiter, asyncHandler(controller.register));
  router.post('/verify-email', authIpLimiter, asyncHandler(controller.verifyEmail));
  router.post(
    '/resend-verification',
    authIpLimiter,
    authEmailLimiter,
    asyncHandler(controller.resendVerification),
  );
  router.post('/login', authIpLimiter, authEmailLimiter, asyncHandler(controller.login));
  router.post('/refresh', middlewares.requireCsrf, asyncHandler(controller.refresh));
  router.post('/logout', middlewares.requireCsrf, asyncHandler(controller.logout));
  router.post(
    '/forgot-password',
    authIpLimiter,
    authEmailLimiter,
    asyncHandler(controller.forgotPassword),
  );
  router.post('/reset-password', authIpLimiter, asyncHandler(controller.resetPassword));
  router.post('/ws-ticket', middlewares.requireAuth, asyncHandler(controller.issueWsTicket));

  const settingsMutationLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    limit: 60,
    prefix: 'tp:rl:auth:settings:',
    redisClient: middlewares.redisClient,
  });

  router.get('/session/me', middlewares.resolveHttpIdentity, asyncHandler(controller.getSessionMe));
  router.patch(
    '/preferences',
    settingsMutationLimiter,
    middlewares.requireAuth,
    asyncHandler(controller.updatePreferences),
  );
  router.get('/themes', middlewares.requireAuth, asyncHandler(controller.listCustomThemes));
  router.post(
    '/themes',
    settingsMutationLimiter,
    middlewares.requireAuth,
    asyncHandler(controller.createCustomTheme),
  );
  router.patch(
    '/themes/:themeId',
    settingsMutationLimiter,
    middlewares.requireAuth,
    asyncHandler(controller.updateCustomTheme),
  );
  router.delete(
    '/themes/:themeId',
    settingsMutationLimiter,
    middlewares.requireAuth,
    asyncHandler(controller.deleteCustomTheme),
  );
  router.patch(
    '/session/guest-name',
    middlewares.requireCsrf,
    middlewares.resolveHttpIdentity,
    asyncHandler(controller.updateGuestDisplayName),
  );

  router.post(
    '/internal/jobs/email',
    middlewares.verifyQstashSignature,
    asyncHandler(controller.handleEmailJobWebhook),
  );

  return router;
};

