import type { CookieOptions, Request, Response } from 'express';
import { AuthError, TokenReuseDetectedError } from '../../../shared/domain/AppError';
import type { CreateCustomThemeUseCase } from '../application/CreateCustomThemeUseCase';
import type { DeleteCustomThemeUseCase } from '../application/DeleteCustomThemeUseCase';
import type { ForgotPasswordUseCase } from '../application/ForgotPasswordUseCase';
import type { IssueWsTicketUseCase } from '../application/IssueWsTicketUseCase';
import type { LoginUseCase } from '../application/LoginUseCase';
import type { LogoutUseCase } from '../application/LogoutUseCase';
import type { RefreshTokenUseCase } from '../application/RefreshTokenUseCase';
import type { RegisterUseCase } from '../application/RegisterUseCase';
import type { ResendVerificationUseCase } from '../application/ResendVerificationUseCase';
import type { ResetPasswordUseCase } from '../application/ResetPasswordUseCase';
import type { UpdateCustomThemeUseCase } from '../application/UpdateCustomThemeUseCase';
import type { UpdatePreferencesUseCase } from '../application/UpdatePreferencesUseCase';
import type { VerifyEmailUseCase } from '../application/VerifyEmailUseCase';
import type {
  ICustomThemeRepository,
  IEmailSender,
  IGuestSessionRepository,
  IUserRepository,
} from '../domain/ports/auth.ports';
import { dispatchEmailJob } from '../infrastructure/email/EmailJobQueues';
import {
  createCustomThemeSchema,
  emailJobWebhookSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  themeIdParamSchema,
  updateCustomThemeSchema,
  updateGuestNameSchema,
  updatePreferencesSchema,
  verifyEmailSchema,
} from './auth.schemas';

export const REFRESH_COOKIE_NAME = 'tp_refresh_token';

export interface AuthControllerDeps {
  registerUseCase: RegisterUseCase;
  verifyEmailUseCase: VerifyEmailUseCase;
  resendVerificationUseCase: ResendVerificationUseCase;
  loginUseCase: LoginUseCase;
  refreshTokenUseCase: RefreshTokenUseCase;
  logoutUseCase: LogoutUseCase;
  forgotPasswordUseCase: ForgotPasswordUseCase;
  resetPasswordUseCase: ResetPasswordUseCase;
  issueWsTicketUseCase: IssueWsTicketUseCase;
  updatePreferencesUseCase: UpdatePreferencesUseCase;
  createCustomThemeUseCase: CreateCustomThemeUseCase;
  updateCustomThemeUseCase: UpdateCustomThemeUseCase;
  deleteCustomThemeUseCase: DeleteCustomThemeUseCase;
  userRepository: IUserRepository;
  customThemeRepository: ICustomThemeRepository;
  guestSessionRepository: IGuestSessionRepository;
  emailSender: IEmailSender;
  appUrl: string;
  refreshTokenTtlDays: number;
  isProduction: boolean;
  cookieSameSite: 'lax' | 'none';
}

export class AuthController {
  constructor(private readonly deps: AuthControllerDeps) {}

  private buildRefreshCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      sameSite: this.deps.cookieSameSite,
      secure: this.deps.isProduction || this.deps.cookieSameSite === 'none',
      path: '/api/v1/auth',
      maxAge: this.deps.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
    };
  }

  private clearRefreshCookie(response: Response): void {
    response.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: this.deps.cookieSameSite,
      secure: this.deps.isProduction || this.deps.cookieSameSite === 'none',
      path: '/api/v1/auth',
    });
  }

  public register = async (request: Request, response: Response): Promise<void> => {
    const body = registerSchema.parse(request.body);
    const result = await this.deps.registerUseCase.execute({
      username: body.username,
      email: body.email,
      password: body.password,
      appUrl: this.deps.appUrl,
    });

    response.status(201).json({
      message: 'Account created. Please verify your email address before signing in.',
      user: result,
    });
  };

  public verifyEmail = async (request: Request, response: Response): Promise<void> => {
    const body = verifyEmailSchema.parse(request.body);
    await this.deps.verifyEmailUseCase.execute({ rawToken: body.token });
    response.status(200).json({ message: 'Email verified successfully. You may now sign in.' });
  };

  public resendVerification = async (request: Request, response: Response): Promise<void> => {
    const body = resendVerificationSchema.parse(request.body);
    await this.deps.resendVerificationUseCase.execute({
      email: body.email,
      appUrl: this.deps.appUrl,
    });
    response.status(200).json({
      message: 'If an unverified account exists for that email, a verification link has been sent.',
    });
  };

  public login = async (request: Request, response: Response): Promise<void> => {
    const body = loginSchema.parse(request.body);
    const result = await this.deps.loginUseCase.execute({
      email: body.email,
      password: body.password,
      refreshTokenTtlDays: this.deps.refreshTokenTtlDays,
    });

    response.cookie(
      REFRESH_COOKIE_NAME,
      result.rawRefreshToken,
      this.buildRefreshCookieOptions(),
    );

    response.status(200).json({
      accessToken: result.accessToken,
      user: result.user,
    });
  };

  public refresh = async (request: Request, response: Response): Promise<void> => {
    const rawRefreshToken = request.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    if (!rawRefreshToken) {
      throw new AuthError('Missing refresh token cookie', 'MISSING_REFRESH_TOKEN');
    }

    try {
      const result = await this.deps.refreshTokenUseCase.execute({
        rawRefreshToken,
        refreshTokenTtlDays: this.deps.refreshTokenTtlDays,
      });

      response.cookie(
        REFRESH_COOKIE_NAME,
        result.rawRefreshToken,
        this.buildRefreshCookieOptions(),
      );

      response.status(200).json({ accessToken: result.accessToken });
    } catch (error) {
      if (error instanceof TokenReuseDetectedError || error instanceof AuthError) {
        this.clearRefreshCookie(response);
      }
      throw error;
    }
  };

  public logout = async (request: Request, response: Response): Promise<void> => {
    const rawRefreshToken = request.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    await this.deps.logoutUseCase.execute({ rawRefreshToken });
    this.clearRefreshCookie(response);
    response.status(200).json({ message: 'Signed out' });
  };

  public forgotPassword = async (request: Request, response: Response): Promise<void> => {
    const body = forgotPasswordSchema.parse(request.body);
    await this.deps.forgotPasswordUseCase.execute({
      email: body.email,
      appUrl: this.deps.appUrl,
    });
    response.status(200).json({
      message: 'If a verified account matches that email, a password reset link has been sent.',
    });
  };

  public resetPassword = async (request: Request, response: Response): Promise<void> => {
    const body = resetPasswordSchema.parse(request.body);
    await this.deps.resetPasswordUseCase.execute({
      rawToken: body.token,
      newPassword: body.newPassword,
    });
    this.clearRefreshCookie(response);
    response.status(200).json({ message: 'Password reset successfully. Please sign in.' });
  };

  public issueWsTicket = async (request: Request, response: Response): Promise<void> => {
    if (!request.authenticatedUser) {
      throw new AuthError('Authentication required', 'UNAUTHORIZED');
    }
    const ticketResult = await this.deps.issueWsTicketUseCase.execute(request.authenticatedUser);
    response.status(200).json(ticketResult);
  };

  public getSessionMe = async (request: Request, response: Response): Promise<void> => {
    const identity = request.playerIdentity;
    if (!identity) {
      throw new AuthError('Identity not resolved', 'UNAUTHORIZED');
    }

    if (identity.kind === 'user') {
      const [user, customThemes] = await Promise.all([
        this.deps.userRepository.findById(identity.userId),
        this.deps.customThemeRepository.listByUser(identity.userId),
      ]);
      if (!user) {
        throw new AuthError('User not found', 'USER_NOT_FOUND');
      }

      response.status(200).json({
        identityType: 'user',
        playerKey: identity.playerKey,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          preferredTheme: user.preferredTheme,
          preferredIndicator: user.preferredIndicator,
          preferences: user.preferences,
          customThemes,
        },
        guest: null,
      });
      return;
    }

    response.status(200).json({
      identityType: 'guest',
      playerKey: identity.playerKey,
      user: null,
      guest: {
        id: identity.guestSessionId,
        displayName: identity.displayName,
      },
    });
  };

  public updatePreferences = async (request: Request, response: Response): Promise<void> => {
    if (!request.authenticatedUser) {
      throw new AuthError('Authentication required', 'UNAUTHORIZED');
    }
    const body = updatePreferencesSchema.parse(request.body);
    const updatedUser = await this.deps.updatePreferencesUseCase.execute({
      userId: request.authenticatedUser.userId,
      preferredTheme: body.preferredTheme,
      preferredIndicator: body.preferredIndicator,
      preferences: body.preferences,
    });

    response.status(200).json({
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        email: updatedUser.email,
        preferredTheme: updatedUser.preferredTheme,
        preferredIndicator: updatedUser.preferredIndicator,
        preferences: updatedUser.preferences,
      },
    });
  };

  public listCustomThemes = async (request: Request, response: Response): Promise<void> => {
    if (!request.authenticatedUser) {
      throw new AuthError('Authentication required', 'UNAUTHORIZED');
    }
    const themes = await this.deps.customThemeRepository.listByUser(
      request.authenticatedUser.userId,
    );
    response.status(200).json({ themes });
  };

  public createCustomTheme = async (request: Request, response: Response): Promise<void> => {
    if (!request.authenticatedUser) {
      throw new AuthError('Authentication required', 'UNAUTHORIZED');
    }
    const body = createCustomThemeSchema.parse(request.body);
    const theme = await this.deps.createCustomThemeUseCase.execute({
      userId: request.authenticatedUser.userId,
      name: body.name,
      palette: body.palette,
    });
    response.status(201).json({ theme });
  };

  public updateCustomTheme = async (request: Request, response: Response): Promise<void> => {
    if (!request.authenticatedUser) {
      throw new AuthError('Authentication required', 'UNAUTHORIZED');
    }
    const params = themeIdParamSchema.parse(request.params);
    const body = updateCustomThemeSchema.parse(request.body);
    const theme = await this.deps.updateCustomThemeUseCase.execute({
      themeId: params.themeId,
      userId: request.authenticatedUser.userId,
      name: body.name,
      palette: body.palette,
    });
    response.status(200).json({ theme });
  };

  public deleteCustomTheme = async (request: Request, response: Response): Promise<void> => {
    if (!request.authenticatedUser) {
      throw new AuthError('Authentication required', 'UNAUTHORIZED');
    }
    const params = themeIdParamSchema.parse(request.params);
    const result = await this.deps.deleteCustomThemeUseCase.execute({
      themeId: params.themeId,
      userId: request.authenticatedUser.userId,
    });
    response.status(200).json(result);
  };

  public updateGuestDisplayName = async (request: Request, response: Response): Promise<void> => {
    const identity = request.playerIdentity;
    if (!identity || identity.kind !== 'guest') {
      throw new AuthError('Guest session required', 'GUEST_SESSION_REQUIRED');
    }
    const body = updateGuestNameSchema.parse(request.body);
    const updatedGuest = await this.deps.guestSessionRepository.updateDisplayName(
      identity.guestSessionId,
      body.displayName,
    );
    if (!updatedGuest) {
      throw new AuthError('Guest session expired', 'GUEST_SESSION_EXPIRED');
    }

    response.status(200).json({
      guest: {
        id: updatedGuest.id,
        displayName: updatedGuest.displayName,
      },
    });
  };

  public handleEmailJobWebhook = async (request: Request, response: Response): Promise<void> => {
    const payload = emailJobWebhookSchema.parse(request.body);
    await dispatchEmailJob(payload, this.deps.emailSender);
    response.status(200).json({ delivered: true });
  };
}

