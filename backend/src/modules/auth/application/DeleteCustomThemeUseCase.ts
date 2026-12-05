import { NotFoundError } from '../../../shared/domain/AppError';
import type { IUnitOfWork } from '../../../shared/domain/IUnitOfWork';
import type { ICustomThemeRepository, IUserRepository } from '../domain/ports/auth.ports';

export interface DeleteCustomThemeInput {
  themeId: string;
  userId: string;
}

export class DeleteCustomThemeUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly customThemeRepository: ICustomThemeRepository,
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  public async execute(input: DeleteCustomThemeInput): Promise<{ resetPreferredThemeTo: string | null }> {
    return this.unitOfWork.run(async (transaction) => {
      const user = await this.userRepository.findByIdForUpdate(input.userId, transaction);
      if (!user) {
        throw new NotFoundError('User not found', 'USER_NOT_FOUND');
      }

      const deleted = await this.customThemeRepository.deleteForUser(
        input.themeId,
        input.userId,
        transaction,
      );
      if (!deleted) {
        throw new NotFoundError('Custom theme not found', 'THEME_NOT_FOUND');
      }

      let resetPreferredThemeTo: string | null = null;
      if (user.preferredTheme === input.themeId) {
        resetPreferredThemeTo = 'stealth';
        await this.userRepository.updatePreferences(
          input.userId,
          { preferredTheme: resetPreferredThemeTo },
          transaction,
        );
      }

      return { resetPreferredThemeTo };
    });
  }
}

