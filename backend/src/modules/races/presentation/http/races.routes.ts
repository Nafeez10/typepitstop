import { Router, type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import type { RacesController } from './races.controller';

const asyncHandler =
  (handler: (request: Request, response: Response, next: NextFunction) => Promise<void>) =>
  (request: Request, response: Response, next: NextFunction): void => {
    void handler(request, response, next).catch(next);
  };

export const createRacesRouter = (
  controller: RacesController,
  middlewares: {
    requireCsrf: RequestHandler;
    resolveHttpIdentity: RequestHandler;
    verifyQstashSignature: RequestHandler;
  },
): Router => {
  const router = Router();

  router.post(
    '/rooms',
    middlewares.requireCsrf,
    middlewares.resolveHttpIdentity,
    asyncHandler(controller.createRoom),
  );
  router.get(
    '/rooms/:roomCode',
    middlewares.resolveHttpIdentity,
    asyncHandler(controller.getRoom),
  );

  router.post(
    '/internal/jobs/countdown',
    middlewares.verifyQstashSignature,
    asyncHandler(controller.handleCountdownJob),
  );
  router.post(
    '/internal/jobs/grace-timeout',
    middlewares.verifyQstashSignature,
    asyncHandler(controller.handleGraceTimeoutJob),
  );
  router.post(
    '/internal/jobs/persist-race',
    middlewares.verifyQstashSignature,
    asyncHandler(controller.handlePersistRaceJob),
  );

  return router;
};

