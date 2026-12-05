import { ConflictError } from '../../../shared/domain/AppError';
import type { IClock } from '../../../shared/domain/IClock';
import type { IIdGenerator } from '../../../shared/domain/IIdGenerator';
import type { IUnitOfWork } from '../../../shared/domain/IUnitOfWork';
import { User } from '../domain/entities/User';
import type {
  IEmailQueue,
  IPasswordHasher,
  ITokenProvider,
  ITokenRepository,
  IUserRepository,
} from '../domain/ports/auth.ports';

export interface RegisterInput {
  username: string;
  email: string;
  password: string;
  appUrl: string;
}

export interface RegisterOutput {
  userId: string;
  username: string;
  email: string;
}

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

export class RegisterUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly tokenRepository: ITokenRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenProvider: ITokenProvider,
    private readonly emailQueue: IEmailQueue,
    private readonly unitOfWork: IUnitOfWork,
    private readonly clock: IClock,
    private readonly idGenerator: IIdGenerator,
  ) {}

  public async execute(input: RegisterInput): Promise<RegisterOutput> {
    const normalizedEmail = User.normalizeEmail(input.email);
    const normalizedUsername = User.normalizeUsername(input.username);

    const existingEmailUser = await this.userRepository.findByEmail(normalizedEmail);
    if (existingEmailUser) {
      throw new ConflictError('An account with this email already exists', 'EMAIL_ALREADY_EXISTS');
    }

    const existingUsernameUser = await this.userRepository.findByUsername(normalizedUsername);
    if (existingUsernameUser) {
      throw new ConflictError('This username is already taken', 'USERNAME_ALREADY_EXISTS');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const rawVerificationToken = this.idGenerator.generateRandomHex(32);
    const verificationTokenHash = this.tokenProvider.hashOpaqueToken(rawVerificationToken);
    const userId = this.idGenerator.generateUuid();
    const verificationTokenId = this.idGenerator.generateUuid();
    const expiresAt = new Date(this.clock.nowMs() + VERIFICATION_TTL_MS);

    const createdUser = await this.unitOfWork.run(async (transaction) => {
      const user = await this.userRepository.create(
        {
          id: userId,
          username: normalizedUsername,
          email: normalizedEmail,
          passwordHash,
          isEmailVerified: false,
          preferredTheme: 'stealth',
          preferredIndicator: 'percentage',
        },
        transaction,
      );

      await this.tokenRepository.createEmailVerificationToken(
        {
          id: verificationTokenId,
          userId: user.id,
          tokenHash: verificationTokenHash,
          expiresAt,
        },
        transaction,
      );

      return user;
    });

    const verificationLink = `${input.appUrl.replace(/\/$/, '')}/verify-email?token=${rawVerificationToken}`;
    await this.emailQueue.enqueue({
      kind: 'verify_email',
      recipientEmail: createdUser.email,
      username: createdUser.username,
      verificationLink,
    });

    return {
      userId: createdUser.id,
      username: createdUser.username,
      email: createdUser.email,
    };
  }
}
