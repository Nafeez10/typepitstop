import type { IClock } from '../../../shared/domain/IClock';
import type { ITokenProvider, ITokenRepository } from '../domain/ports/auth.ports';

export interface LogoutInput {
  rawRefreshToken: string | undefined;
}

export class LogoutUseCase {
  constructor(
    private readonly tokenRepository: ITokenRepository,
    private readonly tokenProvider: ITokenProvider,
    private readonly clock: IClock,
  ) {}

  public async execute(input: LogoutInput): Promise<void> {
    if (!input.rawRefreshToken) {
      return;
    }

    const tokenHash = this.tokenProvider.hashOpaqueToken(input.rawRefreshToken);
    const existingToken = await this.tokenRepository.findRefreshTokenByHash(tokenHash);
    if (!existingToken) {
      return;
    }

    await this.tokenRepository.revokeRefreshTokenFamily(existingToken.familyId, this.clock.now());
  }
}

