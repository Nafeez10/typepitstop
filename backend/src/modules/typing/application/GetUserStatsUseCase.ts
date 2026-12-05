import type { UserStatsSummary } from '../domain/entities/TypingResult';
import type { IStatsSummaryRepository } from '../domain/ports/typing.ports';

export class GetUserStatsUseCase {
  constructor(private readonly statsSummaryRepository: IStatsSummaryRepository) {}

  public async execute(userId: string): Promise<UserStatsSummary> {
    const summary = await this.statsSummaryRepository.findByUserId(userId);
    if (summary) {
      return summary;
    }

    return {
      userId,
      testsStarted: 0,
      testsCompleted: 0,
      racesPlayed: 0,
      racesWon: 0,
      totalTimeTypingMs: 0,
      avgWpm: 0,
      bestWpm: 0,
      avgAccuracy: 0,
      personalBests: {},
      updatedAt: new Date(),
    };
  }
}

