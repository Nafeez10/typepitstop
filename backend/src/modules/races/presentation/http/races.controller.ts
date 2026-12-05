import type { Request, Response } from 'express';
import { AuthError, RoomError } from '../../../../shared/domain/AppError';
import type { AdvanceCountdownUseCase } from '../../application/AdvanceCountdownUseCase';
import type { CreateRoomUseCase } from '../../application/CreateRoomUseCase';
import type { FinalizeGraceTimeoutUseCase } from '../../application/FinalizeGraceTimeoutUseCase';
import type { RetryPersistRaceUseCase } from '../../application/RetryPersistRaceUseCase';
import type { CompletedRacePersistPayload, IRoomStore } from '../../domain/ports/races.ports';
import {
  createRoomSchema,
  persistRaceWebhookSchema,
  roomCodeParamSchema,
  timerJobWebhookSchema,
} from './races.schemas';

export interface RacesControllerDeps {
  createRoomUseCase: CreateRoomUseCase;
  advanceCountdownUseCase: AdvanceCountdownUseCase;
  finalizeGraceTimeoutUseCase: FinalizeGraceTimeoutUseCase;
  retryPersistRaceUseCase: RetryPersistRaceUseCase;
  roomStore: IRoomStore;
}

export class RacesController {
  constructor(private readonly deps: RacesControllerDeps) {}

  public createRoom = async (request: Request, response: Response): Promise<void> => {
    const identity = request.playerIdentity;
    if (!identity) {
      throw new AuthError('Player identity not resolved', 'UNAUTHORIZED');
    }

    const body = createRoomSchema.parse(request.body ?? {});
    const room = await this.deps.createRoomUseCase.execute({
      identity,
      mode: body.mode,
      modeValue: body.modeValue,
      punctuation: body.punctuation,
      numbers: body.numbers,
    });

    response.status(201).json({
      room: {
        ...room,
        words: [],
      },
    });
  };

  public getRoom = async (request: Request, response: Response): Promise<void> => {
    const params = roomCodeParamSchema.parse(request.params);
    const room = await this.deps.roomStore.getRoom(params.roomCode.toUpperCase());

    if (!room) {
      throw new RoomError('ROOM_NOT_FOUND', 'Race room was not found', 404);
    }

    response.status(200).json({
      room: {
        ...room,
        words: room.status === 'WAITING' ? [] : room.words,
      },
    });
  };

  public handleCountdownJob = async (request: Request, response: Response): Promise<void> => {
    const payload = timerJobWebhookSchema.parse(request.body);
    await this.deps.advanceCountdownUseCase.execute(payload.roomCode);
    response.status(200).json({ processed: true });
  };

  public handleGraceTimeoutJob = async (request: Request, response: Response): Promise<void> => {
    const payload = timerJobWebhookSchema.parse(request.body);
    await this.deps.finalizeGraceTimeoutUseCase.execute(payload.roomCode);
    response.status(200).json({ processed: true });
  };

  public handlePersistRaceJob = async (request: Request, response: Response): Promise<void> => {
    const payload = persistRaceWebhookSchema.parse(request.body) as CompletedRacePersistPayload;
    await this.deps.retryPersistRaceUseCase.execute(payload);
    response.status(200).json({ persisted: true });
  };
}

