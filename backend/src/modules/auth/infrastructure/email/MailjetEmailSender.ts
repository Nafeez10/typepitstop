import Mailjet from 'node-mailjet';
import { logger } from '../../../../shared/infrastructure/logger';
import type { IEmailSender } from '../../domain/ports/auth.ports';

export interface MailjetConfig {
  apiKey: string;
  apiSecret: string;
  fromEmail: string;
  fromName: string;
}

export class MailjetEmailSender implements IEmailSender {
  private readonly client: ReturnType<typeof Mailjet.Client.apiConnect>;

  constructor(private readonly config: MailjetConfig) {
    this.client = Mailjet.Client.apiConnect(config.apiKey, config.apiSecret);
  }

  public async send(message: {
    toEmail: string;
    toName: string;
    subject: string;
    htmlContent: string;
    textContent: string;
  }): Promise<void> {
    await this.client.post('send', { version: 'v3.1' }).request({
      Messages: [
        {
          From: {
            Email: this.config.fromEmail,
            Name: this.config.fromName,
          },
          To: [
            {
              Email: message.toEmail,
              Name: message.toName,
            },
          ],
          Subject: message.subject,
          TextPart: message.textContent,
          HTMLPart: message.htmlContent,
        },
      ],
    });
  }
}

export class ConsoleEmailSender implements IEmailSender {
  public async send(message: {
    toEmail: string;
    toName: string;
    subject: string;
    htmlContent: string;
    textContent: string;
  }): Promise<void> {
    logger.info(
      {
        toEmail: message.toEmail,
        subject: message.subject,
        textContent: message.textContent,
      },
      'ConsoleEmailSender dispatched email (Mailjet credentials not set)',
    );
  }
}
