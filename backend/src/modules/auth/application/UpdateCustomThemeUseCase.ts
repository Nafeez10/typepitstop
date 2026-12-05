import { ConflictError, NotFoundError } from '../../../shared/domain/AppError';
import type { IUnitOfWork } from '../../../shared/domain/IUnitOfWork';
import type { CustomTheme, CustomThemePalette } from '../domain/entities/User';
import type { ICustomThemeRepository } from '../domain/ports/auth.ports';

export interface UpdateCustomThemeInput {
  themeId: string;
  userId: string;
  name?: string;
  palette?: CustomThemePalette;
}

export class UpdateCustomThemeUseCase {
  constructor(
    private readonly customThemeRepository: ICustomThemeRepository,
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  public async execute(input: UpdateCustomThemeInput): Promise<CustomTheme> {
    return this.unitOfWork.run(async (transaction) => {
      const existingTheme = await this.customThemeRepository.findByIdForUser(
        input.themeId,
        input.userId,
        transaction,
      );
      if (!existingTheme) {
        throw new NotFoundError('Custom theme not found', 'THEME_NOT_FOUND');
      }

      if (input.name !== undefined) {
        const duplicate = await this.customThemeRepository.findByNameForUser(
          input.name,
          input.userId,
          transaction,
        );
        if (duplicate && duplicate.id !== existingTheme.id) {
          throw new ConflictError(
            'A custom theme with this name already exists',
            'THEME_NAME_EXISTS',
          );
        }
      }

      const updatedTheme = await this.customThemeRepository.update(input, transaction);
      if (!updatedTheme) {
        throw new NotFoundError('Custom theme not found', 'THEME_NOT_FOUND');
      }
      return updatedTheme;
    });
  }
}

