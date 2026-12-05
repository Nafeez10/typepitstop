import { NotFoundError, ValidationError } from '../../../shared/domain/AppError';
import type { IUnitOfWork } from '../../../shared/domain/IUnitOfWork';
import {
  BUILT_IN_THEME_IDS,
  type User,
  type UserTypingPreferences,
} from '../domain/entities/User';
import type { ICustomThemeRepository, IUserRepository } from '../domain/ports/auth.ports';

export interface UpdatePreferencesUseCaseInput {
  userId: string;
  preferredTheme?: string;
  preferredIndicator?: 'words' | 'percentage';
  preferences?: Partial<UserTypingPreferences>;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class UpdatePreferencesUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly customThemeRepository: ICustomThemeRepository,
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  public async execute(input: UpdatePreferencesUseCaseInput): Promise<User> {
    return this.unitOfWork.run(async (transaction) => {
      const existingUser = await this.userRepository.findByIdForUpdate(input.userId, transaction);
      if (!existingUser) {
        throw new NotFoundError('User not found', 'USER_NOT_FOUND');
      }

      if (input.preferredTheme !== undefined && !BUILT_IN_THEME_IDS.has(input.preferredTheme)) {
        if (!UUID_REGEX.test(input.preferredTheme)) {
          throw new ValidationError('Invalid theme identifier', { code: 'INVALID_THEME_ID' });
        }
        const ownedTheme = await this.customThemeRepository.findByIdForUser(
          input.preferredTheme,
          input.userId,
          transaction,
        );
        if (!ownedTheme) {
          throw new NotFoundError('Custom theme not found', 'THEME_NOT_FOUND');
        }
      }

      const mergedPreferences: UserTypingPreferences | undefined = input.preferences
        ? {
            ...existingUser.preferences,
            ...input.preferences,
          }
        : undefined;

      return this.userRepository.updatePreferences(
        input.userId,
        {
          preferredTheme: input.preferredTheme,
          preferredIndicator: input.preferredIndicator,
          preferences: mergedPreferences,
        },
        transaction,
      );
    });
  }
}

