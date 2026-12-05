import { AuthError } from '../../../shared/domain/AppError';
import type { IClock } from '../../../shared/domain/IClock';
import type { IUnitOfWork } from '../../../shared/domain/IUnitOfWork';
import type {
  IPasswordHasher,
  ITokenProvider,
  ITokenRepository,
  IUserRepository,
} from '../domain/ports/auth.ports';

export interface ResetPasswordInput {
  rawToken: string;
  newPassword: string;
}

export class ResetPasswordUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly tokenRepository: ITokenRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenProvider: ITokenProvider,
    private readonly unitOfWork: IUnitOfWork,
    private readonly clock: IClock,
  ) {}

  public async execute(input: ResetPasswordInput): Promise<void> {
    const tokenHash = this.tokenProvider.hashOpaqueToken(input.rawToken);
    const now = this.clock.now();
    const newPasswordHash = await this.passwordHasher.hash(input.newPassword);

    await this.unitOfWork.run(async (transaction) => {
      const tokenRecord = await this.tokenRepository.findPasswordResetByHash(
        tokenHash,
        transaction,
      );

      if (!tokenRecord || tokenRecord.usedAt !== null || tokenRecord.expiresAt <= now) {
        throw new AuthError('Password reset link is invalid or has expired', 'INVALID_RESET_TOKEN');
      }

      await this.tokenRepository.markPasswordResetUsed(tokenRecord.id, now, transaction);
      await this.userRepository.updatePasswordHash(
        tokenRecord.userId,
        newPasswordHash,
        transaction,
      );
      await this.tokenRepository.revokeAllUserRefreshTokens(tokenRecord.userId, now, transaction);
    });
  }
}

