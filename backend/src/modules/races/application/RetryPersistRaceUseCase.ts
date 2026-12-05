import type { CompletedRacePersistPayload } from '../domain/ports/races.ports';
import type { FinalizeCompletedRaceHelper } from './FinalizeCompletedRaceHelper';

export class RetryPersistRaceUseCase {
  constructor(private readonly finalizeHelper: FinalizeCompletedRaceHelper) {}

  public async execute(payload: CompletedRacePersistPayload): Promise<void> {
    await this.finalizeHelper.persistPayload(payload);
  }
}

