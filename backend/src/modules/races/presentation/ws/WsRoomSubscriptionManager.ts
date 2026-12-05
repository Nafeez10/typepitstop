import { WebSocket } from 'ws';
import { activeRoomsGauge } from '../../../../shared/infrastructure/metrics';
import type { IRoomEventBus, IRoomStore, RoomFrame } from '../../domain/ports/races.ports';

export class WsRoomSubscriptionManager {
  private readonly roomSockets = new Map<string, Set<WebSocket>>();
  private readonly busUnsubscribers = new Map<string, () => void>();

  constructor(
    private readonly roomEventBus: IRoomEventBus,
    private readonly roomStore: IRoomStore,
  ) {}

  public subscribeSocketToRoom(roomCode: string, socket: WebSocket): void {
    const normalizedCode = roomCode.trim().toUpperCase();
    let sockets = this.roomSockets.get(normalizedCode);

    if (!sockets) {
      sockets = new Set<WebSocket>();
      this.roomSockets.set(normalizedCode, sockets);

      const unsubscribe = this.roomEventBus.subscribe(normalizedCode, (frame) => {
        this.broadcastToLocalSockets(normalizedCode, frame);
      });
      this.busUnsubscribers.set(normalizedCode, unsubscribe);
      activeRoomsGauge.set(this.roomSockets.size);
    }

    sockets.add(socket);
  }

  public unsubscribeSocketFromRoom(roomCode: string, socket: WebSocket): void {
    const normalizedCode = roomCode.trim().toUpperCase();
    const sockets = this.roomSockets.get(normalizedCode);
    if (!sockets) {
      return;
    }

    sockets.delete(socket);
    if (sockets.size === 0) {
      this.roomSockets.delete(normalizedCode);
      const unsubscribe = this.busUnsubscribers.get(normalizedCode);
      if (unsubscribe) {
        unsubscribe();
        this.busUnsubscribers.delete(normalizedCode);
      }
      activeRoomsGauge.set(this.roomSockets.size);
    }
  }

  public async resyncRooms(roomCodes: string[]): Promise<void> {
    for (const roomCode of roomCodes) {
      const room = await this.roomStore.getRoom(roomCode);
      if (!room) {
        continue;
      }
      this.broadcastToLocalSockets(roomCode, {
        type: 'ROOM_RESYNC',
        roomCode,
        room: {
          ...room,
          words: room.status === 'WAITING' ? [] : room.words,
        },
      });
    }
  }

  public sendToSocket(socket: WebSocket, payload: unknown): void {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(payload));
    }
  }

  private broadcastToLocalSockets(roomCode: string, frame: RoomFrame): void {
    const sockets = this.roomSockets.get(roomCode);
    if (!sockets) {
      return;
    }

    const serialized = JSON.stringify(frame);
    for (const socket of sockets) {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(serialized);
      }
    }
  }
}

