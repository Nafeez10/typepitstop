import type { Request, Response } from 'express';
import { AuthError } from '../../../shared/domain/AppError';
import type { GeneratePassageUseCase } from '../application/GeneratePassageUseCase';
import type { GetTestHistoryUseCase } from '../application/GetTestHistoryUseCase';
import type { GetUserStatsUseCase } from '../application/GetUserStatsUseCase';
import type { SubmitSoloResultUseCase } from '../application/SubmitSoloResultUseCase';
import {
  generatePassageQuerySchema,
  historyQuerySchema,
  submitSoloResultSchema,
} from './typing.schemas';

export interface TypingControllerDeps {
  generatePassageUseCase: GeneratePassageUseCase;
  submitSoloResultUseCase: SubmitSoloResultUseCase;
  getUserStatsUseCase: GetUserStatsUseCase;
  getTestHistoryUseCase: GetTestHistoryUseCase;
}

export class TypingController {
  constructor(private readonly deps: TypingControllerDeps) {}

  public getPassage = async (request: Request, response: Response): Promise<void> => {
    const query = generatePassageQuerySchema.parse(request.query);
    const userId =
      request.playerIdentity?.kind === 'user' ? request.playerIdentity.userId : null;

    const passage = await this.deps.generatePassageUseCase.execute({
      userId,
      mode: query.mode,
      modeValue: query.modeValue,
      punctuation: query.punctuation,
      numbers: query.numbers,
    });

    response.status(200).json(passage);
  };

  public submitSoloResult = async (request: Request, response: Response): Promise<void> => {
    if (!request.authenticatedUser) {
      throw new AuthError('Authentication required', 'UNAUTHORIZED');
    }

    const body = submitSoloResultSchema.parse(request.body);
    const savedResult = await this.deps.submitSoloResultUseCase.execute({
      userId: request.authenticatedUser.userId,
      passageToken: body.passageToken,
      charCorrect: body.charCorrect,
      charIncorrect: body.charIncorrect,
      charExtra: body.charExtra,
      charMissed: body.charMissed,
      durationMs: body.durationMs,
      wpmTimeline: body.wpmTimeline,
    });

    response.status(201).json({ result: savedResult });
  };

  public getUserStats = async (request: Request, response: Response): Promise<void> => {
    if (!request.authenticatedUser) {
      throw new AuthError('Authentication required', 'UNAUTHORIZED');
    }

    const stats = await this.deps.getUserStatsUseCase.execute(request.authenticatedUser.userId);
    response.status(200).json({ stats });
  };

  public getTestHistory = async (request: Request, response: Response): Promise<void> => {
    if (!request.authenticatedUser) {
      throw new AuthError('Authentication required', 'UNAUTHORIZED');
    }

    const query = historyQuerySchema.parse(request.query);
    const history = await this.deps.getTestHistoryUseCase.execute({
      userId: request.authenticatedUser.userId,
      limit: query.limit,
      offset: query.offset,
      mode: query.mode,
    });

    response.status(200).json(history);
  };
}

