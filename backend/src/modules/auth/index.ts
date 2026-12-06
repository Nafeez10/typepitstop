import type { RequestHandler } from 'express';
import type { Redis } from 'ioredis';
import type { AppEnv } from '../../shared/config/env';
import type { AppDatabase } from '../../shared/db/DrizzleUnitOfWork';
import type { IClock } from '../../shared/domain/IClock';
import type { IIdGenerator } from '../../shared/domain/IIdGenerator';
import type { IUnitOfWork } from '../../shared/domain/IUnitOfWork';
import { CreateCustomThemeUseCase } from './application/CreateCustomThemeUseCase';
import { DeleteCustomThemeUseCase } from './application/DeleteCustomThemeUseCase';
import { ForgotPasswordUseCase } from './application/ForgotPasswordUseCase';
import { IssueWsTicketUseCase } from './application/IssueWsTicketUseCase';
import { LoginUseCase } from './application/LoginUseCase';
import { LogoutUseCase } from './application/LogoutUseCase';
import { RefreshTokenUseCase } from './application/RefreshTokenUseCase';
import { RegisterUseCase } from './application/RegisterUseCase';
import { ResendVerificationUseCase } from './application/ResendVerificationUseCase';
import { ResetPasswordUseCase } from './application/ResetPasswordUseCase';
import { ResolveGuestSessionUseCase } from './application/ResolveGuestSessionUseCase';
import { UpdateCustomThemeUseCase } from './application/UpdateCustomThemeUseCase';
import { UpdatePreferencesUseCase } from './application/UpdatePreferencesUseCase';
import { VerifyEmailUseCase } from './application/VerifyEmailUseCase';
import {
  InProcessEmailQueue,
  QStashEmailQueue,
} from './infrastructure/email/EmailJobQueues';
import {
  ConsoleEmailSender,
  MailjetEmailSender,
} from './infrastructure/email/MailjetEmailSender';
import { DrizzleCustomThemeRepository } from './infrastructure/persistence/DrizzleCustomThemeRepository';
import { DrizzleGuestSessionRepository } from './infrastructure/persistence/DrizzleGuestSessionRepository';
import { DrizzleTokenRepository } from './infrastructure/persistence/DrizzleTokenRepository';
import { DrizzleUserRepository } from './infrastructure/persistence/DrizzleUserRepository';
import { Argon2PasswordHasher } from './infrastructure/security/Argon2PasswordHasher';
import { CookieSigner } from './infrastructure/security/CookieSigner';
import { JwtTokenProvider } from './infrastructure/security/JwtTokenProvider';
import {
  InMemoryWsTicketStore,
  RedisWsTicketStore,
} from './infrastructure/security/WsTicketStore';
import { AuthController } from './presentation/auth.controller';
import { createRequireAuthMiddleware } from './presentation/auth.middleware';
import { createAuthRouter } from './presentation/auth.routes';
import { createRequireCsrfMiddleware } from './presentation/csrf.middleware';
import {
  createResolveHttpIdentityMiddleware,
  GUEST_COOKIE_NAME,
  type PlayerIdentity,
} from './presentation/identity.middleware';

export type { PlayerIdentity } from './presentation/identity.middleware';
export { GUEST_COOKIE_NAME } from './presentation/identity.middleware';

export interface AuthModuleDeps {
  database: AppDatabase;
  redisClient: Redis | null;
  unitOfWork: IUnitOfWork;
  clock: IClock;
  idGenerator: IIdGenerator;
  env: AppEnv;
  verifyQstashSignature: RequestHandler;
}

const parseCookiesFromHeader = (cookieHeader: string | undefined): Record<string, string> => {
  if (!cookieHeader) {
    return {};
  }
  const cookieMap: Record<string, string> = {};
  for (const cookieSegment of cookieHeader.split(';')) {
    const equalsIndex = cookieSegment.indexOf('=');
    if (equalsIndex <= 0) {
      continue;
    }
    const key = cookieSegment.slice(0, equalsIndex).trim();
    const rawValue = cookieSegment.slice(equalsIndex + 1).trim();
    try {
      cookieMap[key] = decodeURIComponent(rawValue);
    } catch {
      cookieMap[key] = rawValue;
    }
  }
  return cookieMap;
};

export const createAuthModule = (deps: AuthModuleDeps) => {
  const userRepository = new DrizzleUserRepository(deps.database);
  const customThemeRepository = new DrizzleCustomThemeRepository(deps.database);
  const tokenRepository = new DrizzleTokenRepository(deps.database);
  const guestSessionRepository = new DrizzleGuestSessionRepository(deps.database);

  const passwordHasher = new Argon2PasswordHasher();
  const tokenProvider = new JwtTokenProvider({
    secret: deps.env.JWT_SECRET,
    issuer: deps.env.JWT_ISSUER,
    audience: deps.env.JWT_AUDIENCE,
    accessTokenTtlSeconds: deps.env.ACCESS_TOKEN_TTL_SECONDS,
  });
  const cookieSigner = new CookieSigner(deps.env.COOKIE_SECRET);
  const wsTicketStore = deps.redisClient
    ? new RedisWsTicketStore(deps.redisClient)
    : new InMemoryWsTicketStore();

  const emailSender =
    deps.env.MAILJET_API_KEY && deps.env.MAILJET_API_SECRET
      ? new MailjetEmailSender({
          apiKey: deps.env.MAILJET_API_KEY,
          apiSecret: deps.env.MAILJET_API_SECRET,
          fromEmail: deps.env.MAILJET_FROM_EMAIL,
          fromName: deps.env.MAILJET_FROM_NAME,
        })
      : new ConsoleEmailSender();

  const inProcessEmailQueue = new InProcessEmailQueue(emailSender);
  const useQStashEmail = Boolean(deps.env.QSTASH_TOKEN && deps.env.BACKEND_PUBLIC_URL);
  const emailQueue = useQStashEmail
    ? new QStashEmailQueue(
        deps.env.QSTASH_TOKEN,
        `${deps.env.BACKEND_PUBLIC_URL?.replace(/\/$/, '')}/api/v1/auth/internal/jobs/email`,
      )
    : inProcessEmailQueue;

  const registerUseCase = new RegisterUseCase(
    userRepository,
    tokenRepository,
    passwordHasher,
    tokenProvider,
    emailQueue,
    deps.unitOfWork,
    deps.clock,
    deps.idGenerator,
  );
  const verifyEmailUseCase = new VerifyEmailUseCase(
    userRepository,
    tokenRepository,
    tokenProvider,
    deps.unitOfWork,
    deps.clock,
  );
  const resendVerificationUseCase = new ResendVerificationUseCase(
    userRepository,
    tokenRepository,
    tokenProvider,
    emailQueue,
    deps.clock,
    deps.idGenerator,
  );
  const loginUseCase = new LoginUseCase(
    userRepository,
    tokenRepository,
    passwordHasher,
    tokenProvider,
    deps.clock,
    deps.idGenerator,
  );
  const refreshTokenUseCase = new RefreshTokenUseCase(
    userRepository,
    tokenRepository,
    tokenProvider,
    deps.unitOfWork,
    deps.clock,
    deps.idGenerator,
  );
  const logoutUseCase = new LogoutUseCase(tokenRepository, tokenProvider, deps.clock);
  const forgotPasswordUseCase = new ForgotPasswordUseCase(
    userRepository,
    tokenRepository,
    tokenProvider,
    emailQueue,
    deps.clock,
    deps.idGenerator,
  );
  const resetPasswordUseCase = new ResetPasswordUseCase(
    userRepository,
    tokenRepository,
    passwordHasher,
    tokenProvider,
    deps.unitOfWork,
    deps.clock,
  );
  const issueWsTicketUseCase = new IssueWsTicketUseCase(wsTicketStore, deps.idGenerator);
  const updatePreferencesUseCase = new UpdatePreferencesUseCase(
    userRepository,
    customThemeRepository,
    deps.unitOfWork,
  );
  const createCustomThemeUseCase = new CreateCustomThemeUseCase(
    userRepository,
    customThemeRepository,
    deps.unitOfWork,
    deps.idGenerator,
  );
  const updateCustomThemeUseCase = new UpdateCustomThemeUseCase(
    customThemeRepository,
    deps.unitOfWork,
  );
  const deleteCustomThemeUseCase = new DeleteCustomThemeUseCase(
    userRepository,
    customThemeRepository,
    deps.unitOfWork,
  );
  const resolveGuestSessionUseCase = new ResolveGuestSessionUseCase(
    guestSessionRepository,
    cookieSigner,
    deps.clock,
    deps.idGenerator,
  );

  const requireAuth = createRequireAuthMiddleware(tokenProvider);
  const requireCsrf = createRequireCsrfMiddleware(
    deps.env.CORS_ORIGINS,
    deps.env.NODE_ENV === 'development',
  );
  const resolveHttpIdentity = createResolveHttpIdentityMiddleware(
    tokenProvider,
    resolveGuestSessionUseCase,
    {
      isProduction: deps.env.NODE_ENV === 'production',
      sameSite: deps.env.COOKIE_SAME_SITE,
    },
  );

  const controller = new AuthController({
    registerUseCase,
    verifyEmailUseCase,
    resendVerificationUseCase,
    loginUseCase,
    refreshTokenUseCase,
    logoutUseCase,
    forgotPasswordUseCase,
    resetPasswordUseCase,
    issueWsTicketUseCase,
    updatePreferencesUseCase,
    createCustomThemeUseCase,
    updateCustomThemeUseCase,
    deleteCustomThemeUseCase,
    userRepository,
    customThemeRepository,
    guestSessionRepository,
    emailSender,
    appUrl: deps.env.APP_URL,
    refreshTokenTtlDays: deps.env.REFRESH_TOKEN_TTL_DAYS,
    isProduction: deps.env.NODE_ENV === 'production',
    cookieSameSite: deps.env.COOKIE_SAME_SITE,
  });

  const router = createAuthRouter(controller, {
    requireAuth,
    requireCsrf,
    resolveHttpIdentity,
    verifyQstashSignature: deps.verifyQstashSignature,
    redisClient: deps.redisClient,
  });

  const resolveWsIdentity = async (params: {
    ticket: string | null;
    cookieHeader: string | undefined;
  }): Promise<{ identity: PlayerIdentity; setGuestCookieHeader?: string } | null> => {
    if (params.ticket) {
      const ticketPayload = await wsTicketStore.consumeTicket(params.ticket);
      if (ticketPayload) {
        return {
          identity: {
            kind: 'user',
            playerKey: `user:${ticketPayload.userId}`,
            userId: ticketPayload.userId,
            displayName: ticketPayload.username,
          },
        };
      }
      return null;
    }

    const parsedCookies = parseCookiesFromHeader(params.cookieHeader);
    const rawGuestCookie = parsedCookies[GUEST_COOKIE_NAME];
    const resolvedGuest = await resolveGuestSessionUseCase.execute(rawGuestCookie);

    return {
      identity: {
        kind: 'guest',
        playerKey: `guest:${resolvedGuest.guestSession.id}`,
        guestSessionId: resolvedGuest.guestSession.id,
        displayName: resolvedGuest.guestSession.displayName,
      },
      ...(resolvedGuest.wasCreated
        ? {
            setGuestCookieHeader: `${GUEST_COOKIE_NAME}=${encodeURIComponent(
              resolvedGuest.signedCookieValue,
            )}; Path=/; Max-Age=${30 * 24 * 60 * 60}; HttpOnly; SameSite=${
              deps.env.COOKIE_SAME_SITE === 'none' ? 'None' : 'Lax'
            }${deps.env.NODE_ENV === 'production' || deps.env.COOKIE_SAME_SITE === 'none' ? '; Secure' : ''}`,
          }
        : {}),
    };
  };

  return {
    router,
    requireAuth,
    requireCsrf,
    resolveHttpIdentity,
    resolveWsIdentity,
    drainEmailQueue: () => inProcessEmailQueue.drain(),
  };
};

