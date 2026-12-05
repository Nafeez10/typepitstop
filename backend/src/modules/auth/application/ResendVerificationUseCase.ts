import type { IClock } from '../../../shared/domain/IClock';
import type { IIdGenerator } from '../../../shared/domain/IIdGenerator';
import { User } from '../domain/entities/User';
import type {
  IEmailQueue,
  ITokenProvider,
  ITokenRepository,
  IUserRepository,
} from '../domain/ports/auth.ports';

export interface ResendVerificationInput {
  email: string;
  appUrl: string;
}

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

export class ResendVerificationUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly tokenRepository: ITokenRepository,
    private readonly tokenProvider: ITokenProvider,
    private readonly emailQueue: IEmailQueue,
    private readonly clock: IClock,
    private readonly idGenerator: IIdGenerator,
  ) {}

  public async execute(input: ResendVerificationInput): Promise<void> {
    const normalizedEmail = User.normalizeEmail(input.email);
    const user = await this.userRepository.findByEmail(normalizedEmail);

    if (!user || user.isEmailVerified) {
      return;
    }

    const rawToken = this.idGenerator.generateRandomHex(32);
    const tokenHash = this.tokenProvider.hashOpaqueToken(rawToken);
    const expiresAt = new Date(this.clock.nowMs() + VERIFICATION_TTL_MS);

    await this.tokenRepository.createEmailVerificationToken({
      id: this.idGenerator.generateUuid(),
      userId: user.id,
      tokenHash,
      expiresAt,
    });

    const verificationLink = `${input.appUrl.replace(/\/$/, '')}/verify-email?token=${rawToken}`;
    await this.emailQueue.enqueue({
      kind: 'verify_email',
      recipientEmail: user.email,
      username: user.username,
      verificationLink,
    });
  }
}
