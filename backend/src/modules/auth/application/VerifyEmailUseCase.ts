import { AuthError } from '../../../shared/domain/AppError';
import type { IClock } from '../../../shared/domain/IClock';
import type { IUnitOfWork } from '../../../shared/domain/IUnitOfWork';
import type {
  ITokenProvider,
  ITokenRepository,
  IUserRepository,
} from '../domain/ports/auth.ports';

export interface VerifyEmailInput {
  rawToken: string;
}

export class VerifyEmailUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly tokenRepository: ITokenRepository,
    private readonly tokenProvider: ITokenProvider,
    private readonly unitOfWork: IUnitOfWork,
    private readonly clock: IClock,
  ) {}

  public async execute(input: VerifyEmailInput): Promise<void> {
    const tokenHash = this.tokenProvider.hashOpaqueToken(input.rawToken);
    const now = this.clock.now();

    await this.unitOfWork.run(async (transaction) => {
      const tokenRecord = await this.tokenRepository.findEmailVerificationByHash(
        tokenHash,
        transaction,
      );

      if (!tokenRecord || tokenRecord.usedAt !== null || tokenRecord.expiresAt <= now) {
        throw new AuthError('Verification link is invalid or has expired', 'INVALID_VERIFY_TOKEN');
      }

      await this.tokenRepository.markEmailVerificationUsed(tokenRecord.id, now, transaction);
      await this.userRepository.markEmailVerified(tokenRecord.userId, transaction);
    });
  }
}
