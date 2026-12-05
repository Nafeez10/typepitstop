import {
  AuthError,
  TokenReuseDetectedError,
} from '../../../shared/domain/AppError';
import type { IClock } from '../../../shared/domain/IClock';
import type { IIdGenerator } from '../../../shared/domain/IIdGenerator';
import type { IUnitOfWork } from '../../../shared/domain/IUnitOfWork';
import { authEventsCounter } from '../../../shared/infrastructure/metrics';
import type {
  ITokenProvider,
  ITokenRepository,
  IUserRepository,
} from '../domain/ports/auth.ports';

export interface RefreshTokenInput {
  rawRefreshToken: string;
  refreshTokenTtlDays: number;
}

export interface RefreshTokenOutput {
  accessToken: string;
  rawRefreshToken: string;
}

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export class RefreshTokenUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly tokenRepository: ITokenRepository,
    private readonly tokenProvider: ITokenProvider,
    private readonly unitOfWork: IUnitOfWork,
    private readonly clock: IClock,
    private readonly idGenerator: IIdGenerator,
  ) {}

  public async execute(input: RefreshTokenInput): Promise<RefreshTokenOutput> {
    const tokenHash = this.tokenProvider.hashOpaqueToken(input.rawRefreshToken);
    const now = this.clock.now();

    return this.unitOfWork.run(async (transaction) => {
      const existingToken = await this.tokenRepository.findRefreshTokenByHash(
        tokenHash,
        transaction,
      );

      if (!existingToken) {
        authEventsCounter.inc({ event: 'refresh', outcome: 'not_found' });
        throw new AuthError('Invalid refresh token', 'INVALID_REFRESH_TOKEN');
      }

      if (existingToken.revokedAt !== null) {
        await this.tokenRepository.revokeRefreshTokenFamily(
          existingToken.familyId,
          now,
          transaction,
        );
        authEventsCounter.inc({ event: 'refresh', outcome: 'reuse_detected' });
        throw new TokenReuseDetectedError();
      }

      if (existingToken.expiresAt <= now) {
        authEventsCounter.inc({ event: 'refresh', outcome: 'expired' });
        throw new AuthError('Refresh token expired', 'REFRESH_TOKEN_EXPIRED');
      }

      const user = await this.userRepository.findById(existingToken.userId, transaction);
      if (!user) {
        throw new AuthError('User account no longer exists', 'INVALID_REFRESH_TOKEN');
      }

      const nextTokenId = this.idGenerator.generateUuid();
      const nextRawRefreshToken = this.idGenerator.generateRandomHex(48);
      const nextTokenHash = this.tokenProvider.hashOpaqueToken(nextRawRefreshToken);
      const expiresAt = new Date(this.clock.nowMs() + input.refreshTokenTtlDays * DAY_IN_MS);

      await this.tokenRepository.revokeRefreshToken(
        existingToken.id,
        now,
        nextTokenId,
        transaction,
      );

      await this.tokenRepository.createRefreshToken(
        {
          id: nextTokenId,
          userId: user.id,
          familyId: existingToken.familyId,
          tokenHash: nextTokenHash,
          expiresAt,
        },
        transaction,
      );

      const accessToken = this.tokenProvider.signAccessToken({
        userId: user.id,
        username: user.username,
      });

      authEventsCounter.inc({ event: 'refresh', outcome: 'success' });

      return {
        accessToken,
        rawRefreshToken: nextRawRefreshToken,
      };
    });
  }
}
