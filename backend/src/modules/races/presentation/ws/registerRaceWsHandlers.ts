import type { WebSocket } from 'ws';
import type { FinishRaceUseCase } from '../../application/FinishRaceUseCase';
import type { JoinRoomUseCase } from '../../application/JoinRoomUseCase';
import type { LeaveRoomUseCase } from '../../application/LeaveRoomUseCase';
import type { RequestRematchUseCase } from '../../application/RequestRematchUseCase';
import type { StartRaceUseCase } from '../../application/StartRaceUseCase';
import type { SubmitProgressUseCase } from '../../application/SubmitProgressUseCase';
import type { ToggleReadyUseCase } from '../../application/ToggleReadyUseCase';
import type { WsCommandRegistry, WsConnectionSession } from './WsCommandRegistry';
import type { WsRoomSubscriptionManager } from './WsRoomSubscriptionManager';

export interface RaceWsHandlersDeps {
  joinRoomUseCase: JoinRoomUseCase;
  leaveRoomUseCase: LeaveRoomUseCase;
  toggleReadyUseCase: ToggleReadyUseCase;
  startRaceUseCase: StartRaceUseCase;
  submitProgressUseCase: SubmitProgressUseCase;
  finishRaceUseCase: FinishRaceUseCase;
  requestRematchUseCase: RequestRematchUseCase;
  subscriptionManager: WsRoomSubscriptionManager;
  onPlayerJoinedRoomSocket: (
    roomCode: string,
    playerKey: string,
    socket: WebSocket,
  ) => void;
  onPlayerLeftRoomSocket: (roomCode: string, playerKey: string, socket: WebSocket) => void;
}

export const registerRaceWsHandlers = (
  registry: WsCommandRegistry,
  deps: RaceWsHandlersDeps,
): void => {
  registry.register('PING', async (session: WsConnectionSession) => {
    deps.subscriptionManager.sendToSocket(session.socket, { type: 'PONG' });
  });

  registry.register('ROOM_JOIN', async (session, message) => {
    const normalizedCode = message.roomCode.trim().toUpperCase();
    deps.onPlayerJoinedRoomSocket(normalizedCode, session.identity.playerKey, session.socket);
    deps.subscriptionManager.subscribeSocketToRoom(normalizedCode, session.socket);
    session.roomCodes.add(normalizedCode);

    try {
      const room = await deps.joinRoomUseCase.execute({
        roomCode: normalizedCode,
        identity: session.identity,
      });

      deps.subscriptionManager.sendToSocket(session.socket, {
        type: 'ROOM_JOINED',
        roomCode: room.roomCode,
        selfPlayerKey: session.identity.playerKey,
        room: {
          ...room,
          words: room.status === 'WAITING' ? [] : room.words,
        },
      });
    } catch (error) {
      session.roomCodes.delete(normalizedCode);
      deps.subscriptionManager.unsubscribeSocketFromRoom(normalizedCode, session.socket);
      deps.onPlayerLeftRoomSocket(normalizedCode, session.identity.playerKey, session.socket);
      throw error;
    }
  });

  registry.register('ROOM_LEAVE', async (session, message) => {
    const normalizedCode = message.roomCode.trim().toUpperCase();
    session.roomCodes.delete(normalizedCode);
    deps.subscriptionManager.unsubscribeSocketFromRoom(normalizedCode, session.socket);
    deps.onPlayerLeftRoomSocket(normalizedCode, session.identity.playerKey, session.socket);
    await deps.leaveRoomUseCase.execute({
      roomCode: normalizedCode,
      playerKey: session.identity.playerKey,
    });
  });

  registry.register('PLAYER_READY', async (session, message) => {
    await deps.toggleReadyUseCase.execute({
      roomCode: message.roomCode,
      playerKey: session.identity.playerKey,
      isReady: message.isReady,
    });
  });

  registry.register('RACE_START', async (session, message) => {
    await deps.startRaceUseCase.execute({
      roomCode: message.roomCode,
      hostPlayerKey: session.identity.playerKey,
    });
  });

  registry.register('RACE_PROGRESS', async (session, message) => {
    await deps.submitProgressUseCase.execute({
      roomCode: message.roomCode,
      playerKey: session.identity.playerKey,
      progress: {
        wordIndex: message.wordIndex,
        charIndex: message.charIndex,
        correctChars: message.correctChars,
        incorrectChars: message.incorrectChars,
        extraChars: message.extraChars,
        missedChars: message.missedChars,
      },
    });
  });

  registry.register('RACE_FINISH', async (session, message) => {
    await deps.finishRaceUseCase.execute({
      roomCode: message.roomCode,
      playerKey: session.identity.playerKey,
      progress: {
        wordIndex: message.wordIndex,
        charIndex: message.charIndex,
        correctChars: message.correctChars,
        incorrectChars: message.incorrectChars,
        extraChars: message.extraChars,
        missedChars: message.missedChars,
      },
    });
  });

  registry.register('RACE_REMATCH', async (session, message) => {
    await deps.requestRematchUseCase.execute({
      roomCode: message.roomCode,
      hostPlayerKey: session.identity.playerKey,
    });
  });
};

