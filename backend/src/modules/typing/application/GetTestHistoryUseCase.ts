import type { TypingMode, TypingResult } from '../domain/entities/TypingResult';
import type { ITypingResultRepository } from '../domain/ports/typing.ports';

export interface GetTestHistoryInput {
  userId: string;
  limit: number;
  offset: number;
  mode?: TypingMode;
}

export class GetTestHistoryUseCase {
  constructor(private readonly typingResultRepository: ITypingResultRepository) {}

  public async execute(
    input: GetTestHistoryInput,
  ): Promise<{ results: TypingResult[]; totalCount: number }> {
    return this.typingResultRepository.listByUser(input.userId, {
      limit: input.limit,
      offset: input.offset,
      mode: input.mode,
    });
  }
}

