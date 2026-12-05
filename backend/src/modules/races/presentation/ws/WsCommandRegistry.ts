import type { WebSocket } from 'ws';
import type { PlayerIdentity } from '../../../auth/index';
import type { IncomingWsMessage } from './ws.schemas';

export interface WsConnectionSession {
  socket: WebSocket;
  identity: PlayerIdentity;
  roomCodes: Set<string>;
}

export type WsCommandHandler<TMessage extends IncomingWsMessage = IncomingWsMessage> = (
  session: WsConnectionSession,
  message: TMessage,
) => Promise<void>;

export class WsCommandRegistry {
  private readonly handlers = new Map<IncomingWsMessage['type'], WsCommandHandler>();

  public register<TType extends IncomingWsMessage['type']>(
    type: TType,
    handler: WsCommandHandler<Extract<IncomingWsMessage, { type: TType }>>,
  ): void {
    this.handlers.set(type, handler as WsCommandHandler);
  }

  public async dispatch(session: WsConnectionSession, message: IncomingWsMessage): Promise<void> {
    const handler = this.handlers.get(message.type);
    if (!handler) {
      return;
    }
    await handler(session, message);
  }
}

