import { AuthError } from '../../../shared/domain/AppError';
import type { IClock } from '../../../shared/domain/IClock';
import type { IIdGenerator } from '../../../shared/domain/IIdGenerator';
import { authEventsCounter } from '../../../shared/infrastructure/metrics';
import { User, type UserTypingPreferences } from '../domain/entities/User';
import type {
  IPasswordHasher,
  ITokenProvider,
  ITokenRepository,
  IUserRepository,
} from '../domain/ports/auth.ports';

export interface LoginInput {
  email: string;
  password: string;
  refreshTokenTtlDays: number;
}

export interface LoginOutput {
  accessToken: string;
  rawRefreshToken: string;
  user: {
    id: string;
    username: string;
    email: string;
    preferredTheme: string;
    preferredIndicator: 'words' | 'percentage';
    preferences: UserTypingPreferences;
  };
}

const DUMMY_ARGON2_HASH =
  '$argon2id$v=19$m=65536,t=3,p=4$c29tZXNhbHRmb3JkdW1teWhhc2g$9sR8W6Q8x8Z3kR8G3dR0f8qJ7s1b0V7z4wK5Y6tR2jU';
const DAY_IN_MS = 24 * 60 * 60 * 1000;

export class LoginUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly tokenRepository: ITokenRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenProvider: ITokenProvider,
    private readonly clock: IClock,
    private readonly idGenerator: IIdGenerator,
  ) {}

  public async execute(input: LoginInput): Promise<LoginOutput> {
    const normalizedEmail = User.normalizeEmail(input.email);
    const user = await this.userRepository.findByEmail(normalizedEmail);

    const passwordMatches = await this.passwordHasher.verify(
      user?.passwordHash ?? DUMMY_ARGON2_HASH,
      input.password,
    );

    if (!user || !passwordMatches) {
      authEventsCounter.inc({ event: 'login', outcome: 'invalid_credentials' });
      throw new AuthError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    if (!user.isEmailVerified) {
      authEventsCounter.inc({ event: 'login', outcome: 'unverified_email' });
      throw new AuthError(
        'Please verify your email address before signing in',
        'EMAIL_NOT_VERIFIED',
      );
    }

    const accessToken = this.tokenProvider.signAccessToken({
      userId: user.id,
      username: user.username,
    });

    const rawRefreshToken = this.idGenerator.generateRandomHex(48);
    const refreshTokenHash = this.tokenProvider.hashOpaqueToken(rawRefreshToken);
    const familyId = this.idGenerator.generateUuid();
    const expiresAt = new Date(this.clock.nowMs() + input.refreshTokenTtlDays * DAY_IN_MS);

    await this.tokenRepository.createRefreshToken({
      id: this.idGenerator.generateUuid(),
      userId: user.id,
      familyId,
      tokenHash: refreshTokenHash,
      expiresAt,
    });

    authEventsCounter.inc({ event: 'login', outcome: 'success' });

    return {
      accessToken,
      rawRefreshToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        preferredTheme: user.preferredTheme,
        preferredIndicator: user.preferredIndicator,
        preferences: user.preferences,
      },
    };
  }
}
