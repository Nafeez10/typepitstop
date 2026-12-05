import { Router, type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import type { TypingController } from './typing.controller';

const asyncHandler =
  (handler: (request: Request, response: Response, next: NextFunction) => Promise<void>) =>
  (request: Request, response: Response, next: NextFunction): void => {
    void handler(request, response, next).catch(next);
  };

export const createTypingRouter = (
  controller: TypingController,
  middlewares: {
    requireAuth: RequestHandler;
    resolveHttpIdentity: RequestHandler;
  },
): Router => {
  const router = Router();

  router.get('/passage', middlewares.resolveHttpIdentity, asyncHandler(controller.getPassage));
  router.post('/results', middlewares.requireAuth, asyncHandler(controller.submitSoloResult));
  router.get('/stats', middlewares.requireAuth, asyncHandler(controller.getUserStats));
  router.get('/history', middlewares.requireAuth, asyncHandler(controller.getTestHistory));

  return router;
};

