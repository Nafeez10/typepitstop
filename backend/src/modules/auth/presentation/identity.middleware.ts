import type { NextFunction, Request, Response } from 'express';
import type { CookieOptions } from 'express';
import type { ResolveGuestSessionUseCase } from '../application/ResolveGuestSessionUseCase';
import type { ITokenProvider } from '../domain/ports/auth.ports';
import { extractBearerToken } from './auth.middleware';

export const GUEST_COOKIE_NAME = 'tp_guest_sid';
const GUEST_COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export type PlayerIdentity =
  | {
      kind: 'user';
      playerKey: string;
      userId: string;
      displayName: string;
    }
  | {
      kind: 'guest';
      playerKey: string;
      guestSessionId: string;
      displayName: string;
    };

declare global {
  namespace Express {
    interface Request {
      playerIdentity?: PlayerIdentity;
    }
  }
}

export const buildGuestCookieOptions = (
  isProduction: boolean,
  sameSite: 'lax' | 'none',
): CookieOptions => ({
  httpOnly: true,
  sameSite,
  secure: isProduction || sameSite === 'none',
  path: '/',
  maxAge: GUEST_COOKIE_MAX_AGE_MS,
});

export const createResolveHttpIdentityMiddleware = (
  tokenProvider: ITokenProvider,
  resolveGuestSessionUseCase: ResolveGuestSessionUseCase,
  cookieConfig: { isProduction: boolean; sameSite: 'lax' | 'none' },
) => {
  return async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const bearerToken = extractBearerToken(request);
      if (bearerToken) {
        const claims = tokenProvider.verifyAccessToken(bearerToken);
        request.authenticatedUser = {
          userId: claims.sub,
          username: claims.username,
        };
        request.playerIdentity = {
          kind: 'user',
          playerKey: `user:${claims.sub}`,
          userId: claims.sub,
          displayName: claims.username,
        };
        next();
        return;
      }

      const rawGuestCookie = request.cookies?.[GUEST_COOKIE_NAME] as string | undefined;
      const resolvedGuest = await resolveGuestSessionUseCase.execute(rawGuestCookie);

      if (resolvedGuest.wasCreated) {
        response.cookie(
          GUEST_COOKIE_NAME,
          resolvedGuest.signedCookieValue,
          buildGuestCookieOptions(cookieConfig.isProduction, cookieConfig.sameSite),
        );
      }

      request.playerIdentity = {
        kind: 'guest',
        playerKey: `guest:${resolvedGuest.guestSession.id}`,
        guestSessionId: resolvedGuest.guestSession.id,
        displayName: resolvedGuest.guestSession.displayName,
      };

      next();
    } catch (error) {
      next(error);
    }
  };
};

