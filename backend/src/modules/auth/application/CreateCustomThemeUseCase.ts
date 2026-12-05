import { ConflictError, NotFoundError, ValidationError } from '../../../shared/domain/AppError';
import type { IIdGenerator } from '../../../shared/domain/IIdGenerator';
import type { IUnitOfWork } from '../../../shared/domain/IUnitOfWork';
import type { CustomTheme, CustomThemePalette } from '../domain/entities/User';
import type { ICustomThemeRepository, IUserRepository } from '../domain/ports/auth.ports';

export const MAX_CUSTOM_THEMES_PER_USER = 20;

export interface CreateCustomThemeInput {
  userId: string;
  name: string;
  palette: CustomThemePalette;
}

export class CreateCustomThemeUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly customThemeRepository: ICustomThemeRepository,
    private readonly unitOfWork: IUnitOfWork,
    private readonly idGenerator: IIdGenerator,
  ) {}

  public async execute(input: CreateCustomThemeInput): Promise<CustomTheme> {
    return this.unitOfWork.run(async (transaction) => {
      const user = await this.userRepository.findByIdForUpdate(input.userId, transaction);
      if (!user) {
        throw new NotFoundError('User not found', 'USER_NOT_FOUND');
      }

      const existingCount = await this.customThemeRepository.countByUser(input.userId, transaction);
      if (existingCount >= MAX_CUSTOM_THEMES_PER_USER) {
        throw new ValidationError(
          `You can create at most ${MAX_CUSTOM_THEMES_PER_USER} custom themes`,
          { code: 'CUSTOM_THEME_LIMIT_REACHED' },
        );
      }

      const duplicate = await this.customThemeRepository.findByNameForUser(
        input.name,
        input.userId,
        transaction,
      );
      if (duplicate) {
        throw new ConflictError('A custom theme with this name already exists', 'THEME_NAME_EXISTS');
      }

      return this.customThemeRepository.create(
        {
          id: this.idGenerator.generateUuid(),
          userId: input.userId,
          name: input.name,
          palette: input.palette,
        },
        transaction,
      );
    });
  }
}

