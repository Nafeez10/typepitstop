import type { IClock } from '../../../shared/domain/IClock';
import type { IIdGenerator } from '../../../shared/domain/IIdGenerator';
import { User } from '../domain/entities/User';
import type {
  IEmailQueue,
  ITokenProvider,
  ITokenRepository,
  IUserRepository,
} from '../domain/ports/auth.ports';

export interface ForgotPasswordInput {
  email: string;
  appUrl: string;
}

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

export class ForgotPasswordUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly tokenRepository: ITokenRepository,
    private readonly tokenProvider: ITokenProvider,
    private readonly emailQueue: IEmailQueue,
    private readonly clock: IClock,
    private readonly idGenerator: IIdGenerator,
  ) {}

  public async execute(input: ForgotPasswordInput): Promise<void> {
    const normalizedEmail = User.normalizeEmail(input.email);
    const user = await this.userRepository.findByEmail(normalizedEmail);

    if (!user || !user.isEmailVerified) {
      return;
    }

    const rawResetToken = this.idGenerator.generateRandomHex(32);
    const tokenHash = this.tokenProvider.hashOpaqueToken(rawResetToken);
    const expiresAt = new Date(this.clock.nowMs() + RESET_TOKEN_TTL_MS);

    await this.tokenRepository.createPasswordResetToken({
      id: this.idGenerator.generateUuid(),
      userId: user.id,
      tokenHash,
      expiresAt,
    });

    const resetLink = `${input.appUrl.replace(/\/$/, '')}/reset-password?token=${rawResetToken}`;
    await this.emailQueue.enqueue({
      kind: 'reset_password',
      recipientEmail: user.email,
      username: user.username,
      resetLink,
    });
  }
}

