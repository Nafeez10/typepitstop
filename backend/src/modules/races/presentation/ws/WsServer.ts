import type { IncomingMessage, Server as HttpServer } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocket, WebSocketServer } from 'ws';
import { AppError } from '../../../../shared/domain/AppError';
import { logger } from '../../../../shared/infrastructure/logger';
import { activeWsConnectionsGauge } from '../../../../shared/infrastructure/metrics';
import { isOriginAllowed } from '../../../../shared/security/originMatcher';
import type { PlayerIdentity } from '../../../auth/index';
import type { LeaveRoomUseCase } from '../../application/LeaveRoomUseCase';
import { WsCommandRegistry, type WsConnectionSession } from './WsCommandRegistry';
import type { WsRoomSubscriptionManager } from './WsRoomSubscriptionManager';
import { registerRaceWsHandlers } from './registerRaceWsHandlers';
import { incomingWsMessageSchema } from './ws.schemas';
import type { FinishRaceUseCase } from '../../application/FinishRaceUseCase';
import type { JoinRoomUseCase } from '../../application/JoinRoomUseCase';
import type { RequestRematchUseCase } from '../../application/RequestRematchUseCase';
import type { StartRaceUseCase } from '../../application/StartRaceUseCase';
import type { SubmitProgressUseCase } from '../../application/SubmitProgressUseCase';
import type { ToggleReadyUseCase } from '../../application/ToggleReadyUseCase';

const MAX_WS_PAYLOAD_BYTES = 4096;
const MAX_FRAMES_PER_SECOND = 25;
const HEARTBEAT_INTERVAL_MS = 30_000;
const DUPLICATE_TAB_CLOSE_CODE = 4009;

interface AuthenticatedUpgradeRequest extends IncomingMessage {
  resolvedIdentity?: PlayerIdentity;
  setGuestCookieHeader?: string;
}

export interface WsServerDeps {
  httpServer: HttpServer;
  allowedOrigins: string[];
  allowDevPrivateOrigins?: boolean;
  resolveWsIdentity: (params: {
    ticket: string | null;
    cookieHeader: string | undefined;
  }) => Promise<{ identity: PlayerIdentity; setGuestCookieHeader?: string } | null>;
  joinRoomUseCase: JoinRoomUseCase;
  leaveRoomUseCase: LeaveRoomUseCase;
  toggleReadyUseCase: ToggleReadyUseCase;
  startRaceUseCase: StartRaceUseCase;
  submitProgressUseCase: SubmitProgressUseCase;
  finishRaceUseCase: FinishRaceUseCase;
  requestRematchUseCase: RequestRematchUseCase;
  subscriptionManager: WsRoomSubscriptionManager;
}

export class WsServer {
  private readonly wss: WebSocketServer;
  private readonly sessions = new Map<WebSocket, WsConnectionSession>();
  private readonly isAliveMap = new WeakMap<WebSocket, boolean>();
  private readonly frameCounters = new WeakMap<
    WebSocket,
    { windowStartMs: number; count: number }
  >();
  private readonly roomPlayerSockets = new Map<string, Map<string, WebSocket>>();
  private readonly replacedSockets = new WeakSet<WebSocket>();
  private readonly commandRegistry = new WsCommandRegistry();
  private heartbeatTimer: NodeJS.Timeout | null = null;

  constructor(private readonly deps: WsServerDeps) {
    this.wss = new WebSocketServer({
      noServer: true,
      maxPayload: MAX_WS_PAYLOAD_BYTES,
    });

    registerRaceWsHandlers(this.commandRegistry, {
      joinRoomUseCase: deps.joinRoomUseCase,
      leaveRoomUseCase: deps.leaveRoomUseCase,
      toggleReadyUseCase: deps.toggleReadyUseCase,
      startRaceUseCase: deps.startRaceUseCase,
      submitProgressUseCase: deps.submitProgressUseCase,
      finishRaceUseCase: deps.finishRaceUseCase,
      requestRematchUseCase: deps.requestRematchUseCase,
      subscriptionManager: deps.subscriptionManager,
      onPlayerJoinedRoomSocket: this.handlePlayerSocketAttached,
      onPlayerLeftRoomSocket: this.handlePlayerSocketDetached,
    });

    this.setupUpgradeHandler();
    this.setupConnectionLifecycle();
  }

  private setupUpgradeHandler(): void {
    this.wss.on('headers', (headers: string[], request: AuthenticatedUpgradeRequest) => {
      if (request.setGuestCookieHeader) {
        headers.push(`Set-Cookie: ${request.setGuestCookieHeader}`);
      }
    });

    this.deps.httpServer.on(
      'upgrade',
      (request: AuthenticatedUpgradeRequest, socket: Duplex, head: Buffer) => {
        void this.handleUpgrade(request, socket, head);
      },
    );
  }

  private async handleUpgrade(
    request: AuthenticatedUpgradeRequest,
    socket: Duplex,
    head: Buffer,
  ): Promise<void> {
    try {
      const requestUrl = new URL(request.url ?? '/', 'http://localhost');
      if (requestUrl.pathname !== '/ws') {
        socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
        socket.destroy();
        return;
      }

      const originHeader = request.headers.origin;
      if (
        !isOriginAllowed(
          originHeader,
          this.deps.allowedOrigins,
          Boolean(this.deps.allowDevPrivateOrigins),
        )
      ) {
        socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
        socket.destroy();
        return;
      }

      const ticket = requestUrl.searchParams.get('ticket');
      const identityResult = await this.deps.resolveWsIdentity({
        ticket,
        cookieHeader: request.headers.cookie,
      });

      if (!identityResult) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }

      request.resolvedIdentity = identityResult.identity;
      request.setGuestCookieHeader = identityResult.setGuestCookieHeader;

      this.wss.handleUpgrade(request, socket, head, (wsClient) => {
        this.wss.emit('connection', wsClient, request);
      });
    } catch (error) {
      logger.error({ error }, 'WebSocket upgrade failed');
      socket.write('HTTP/1.1 500 Internal Server Error\r\n\r\n');
      socket.destroy();
    }
  }

  private setupConnectionLifecycle(): void {
    this.wss.on('connection', (wsClient: WebSocket, request: AuthenticatedUpgradeRequest) => {
      const identity = request.resolvedIdentity;
      if (!identity) {
        wsClient.close(1008, 'Identity missing');
        return;
      }

      const session: WsConnectionSession = {
        socket: wsClient,
        identity,
        roomCodes: new Set<string>(),
      };

      this.sessions.set(wsClient, session);
      this.isAliveMap.set(wsClient, true);
      activeWsConnectionsGauge.set(this.sessions.size);

      this.deps.subscriptionManager.sendToSocket(wsClient, {
        type: 'WS_CONNECTED',
        playerKey: identity.playerKey,
        displayName: identity.displayName,
      });

      wsClient.on('pong', () => {
        this.isAliveMap.set(wsClient, true);
      });

      wsClient.on('message', (rawData) => {
        void this.handleMessage(session, rawData.toString('utf8'));
      });

      wsClient.on('close', () => {
        void this.handleSocketClosed(session);
      });
    });

    this.heartbeatTimer = setInterval(() => {
      for (const wsClient of this.sessions.keys()) {
        if (this.isAliveMap.get(wsClient) === false) {
          wsClient.terminate();
          continue;
        }
        this.isAliveMap.set(wsClient, false);
        wsClient.ping();
      }
    }, HEARTBEAT_INTERVAL_MS);
  }

  private async handleMessage(session: WsConnectionSession, rawText: string): Promise<void> {
    if (!this.consumeFrameQuota(session.socket)) {
      this.deps.subscriptionManager.sendToSocket(session.socket, {
        type: 'WS_ERROR',
        code: 'WS_RATE_LIMIT',
        message: 'Too many messages sent per second',
      });
      return;
    }

    try {
      const parsedJson = JSON.parse(rawText) as unknown;
      const message = incomingWsMessageSchema.parse(parsedJson);
      await this.commandRegistry.dispatch(session, message);
    } catch (error) {
      if (error instanceof AppError) {
        this.deps.subscriptionManager.sendToSocket(session.socket, {
          type: 'WS_ERROR',
          code: error.code,
          message: error.message,
        });
        return;
      }

      this.deps.subscriptionManager.sendToSocket(session.socket, {
        type: 'WS_ERROR',
        code: 'INVALID_WS_MESSAGE',
        message: 'Malformed or unsupported WebSocket message',
      });
    }
  }

  private consumeFrameQuota(socket: WebSocket): boolean {
    const nowMs = Date.now();
    const existing = this.frameCounters.get(socket);
    if (!existing || nowMs - existing.windowStartMs >= 1000) {
      this.frameCounters.set(socket, { windowStartMs: nowMs, count: 1 });
      return true;
    }

    if (existing.count >= MAX_FRAMES_PER_SECOND) {
      return false;
    }

    existing.count += 1;
    return true;
  }

  private handlePlayerSocketAttached = (
    roomCode: string,
    playerKey: string,
    socket: WebSocket,
  ): void => {
    let playerMap = this.roomPlayerSockets.get(roomCode);
    if (!playerMap) {
      playerMap = new Map<string, WebSocket>();
      this.roomPlayerSockets.set(roomCode, playerMap);
    }

    const previousSocket = playerMap.get(playerKey);
    if (previousSocket && previousSocket !== socket) {
      this.replacedSockets.add(previousSocket);
      this.deps.subscriptionManager.unsubscribeSocketFromRoom(roomCode, previousSocket);
      previousSocket.close(DUPLICATE_TAB_CLOSE_CODE, 'Replaced by newer connection');
    }

    playerMap.set(playerKey, socket);
  };

  private handlePlayerSocketDetached = (
    roomCode: string,
    playerKey: string,
    socket: WebSocket,
  ): void => {
    const playerMap = this.roomPlayerSockets.get(roomCode);
    if (!playerMap) {
      return;
    }
    if (playerMap.get(playerKey) === socket) {
      playerMap.delete(playerKey);
    }
    if (playerMap.size === 0) {
      this.roomPlayerSockets.delete(roomCode);
    }
  };

  private async handleSocketClosed(session: WsConnectionSession): Promise<void> {
    this.sessions.delete(session.socket);
    activeWsConnectionsGauge.set(this.sessions.size);

    const wasReplaced = this.replacedSockets.has(session.socket);

    for (const roomCode of session.roomCodes) {
      this.deps.subscriptionManager.unsubscribeSocketFromRoom(roomCode, session.socket);
      this.handlePlayerSocketDetached(roomCode, session.identity.playerKey, session.socket);

      if (!wasReplaced) {
        try {
          await this.deps.leaveRoomUseCase.execute({
            roomCode,
            playerKey: session.identity.playerKey,
          });
        } catch (error) {
          logger.error(
            { error, roomCode, playerKey: session.identity.playerKey },
            'Failed to clean up room membership on socket close',
          );
        }
      }
    }

    session.roomCodes.clear();
  }

  public async closeAll(): Promise<void> {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }

    for (const wsClient of this.sessions.keys()) {
      if (wsClient.readyState === WebSocket.OPEN) {
        wsClient.close(1001, 'Server shutting down');
      }
    }

    await new Promise<void>((resolve) => {
      this.wss.close(() => resolve());
    });
  }
}

