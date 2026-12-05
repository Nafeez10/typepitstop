import type { IIdGenerator } from '../../../shared/domain/IIdGenerator';
import type { IWsTicketStore } from '../domain/ports/auth.ports';

export interface IssueWsTicketInput {
  userId: string;
  username: string;
}

const WS_TICKET_TTL_SECONDS = 30;

export class IssueWsTicketUseCase {
  constructor(
    private readonly wsTicketStore: IWsTicketStore,
    private readonly idGenerator: IIdGenerator,
  ) {}

  public async execute(input: IssueWsTicketInput): Promise<{ ticket: string; expiresInSeconds: number }> {
    const ticket = this.idGenerator.generateRandomHex(24);
    await this.wsTicketStore.issueTicket(
      ticket,
      { userId: input.userId, username: input.username },
      WS_TICKET_TTL_SECONDS,
    );

    return {
      ticket,
      expiresInSeconds: WS_TICKET_TTL_SECONDS,
    };
  }
}

