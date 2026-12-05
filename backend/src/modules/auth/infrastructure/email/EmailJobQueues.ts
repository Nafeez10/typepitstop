import { Client as QStashClient } from '@upstash/qstash';
import { logger } from '../../../../shared/infrastructure/logger';
import type { EmailJobPayload, IEmailQueue, IEmailSender } from '../../domain/ports/auth.ports';
import { renderResetPasswordEmail, renderVerificationEmail } from './emailTemplates';

export const dispatchEmailJob = async (
  job: EmailJobPayload,
  emailSender: IEmailSender,
): Promise<void> => {
  const rendered =
    job.kind === 'verify_email'
      ? renderVerificationEmail(job.username, job.verificationLink)
      : renderResetPasswordEmail(job.username, job.resetLink);

  await emailSender.send({
    toEmail: job.recipientEmail,
    toName: job.username,
    subject: rendered.subject,
    htmlContent: rendered.htmlContent,
    textContent: rendered.textContent,
  });
};

export class QStashEmailQueue implements IEmailQueue {
  private readonly qstashClient: QStashClient;

  constructor(
    token: string,
    private readonly callbackUrl: string,
  ) {
    this.qstashClient = new QStashClient({ token });
  }

  public async enqueue(job: EmailJobPayload): Promise<void> {
    await this.qstashClient.publishJSON({
      url: this.callbackUrl,
      body: job,
      retries: 3,
    });
  }
}

export class InProcessEmailQueue implements IEmailQueue {
  private readonly pendingTasks = new Set<Promise<void>>();

  constructor(private readonly emailSender: IEmailSender) {}

  public async enqueue(job: EmailJobPayload): Promise<void> {
    const task = this.deliverWithRetry(job)
      .catch((error) => {
        logger.error({ error, kind: job.kind }, 'InProcessEmailQueue delivery failed');
      })
      .finally(() => {
        this.pendingTasks.delete(task);
      });

    this.pendingTasks.add(task);
  }

  public async drain(): Promise<void> {
    await Promise.allSettled([...this.pendingTasks]);
  }

  private async deliverWithRetry(job: EmailJobPayload): Promise<void> {
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        await dispatchEmailJob(job, this.emailSender);
        return;
      } catch (error) {
        if (attempt === maxAttempts) {
          throw error;
        }
        const backoffMs = attempt * 500;
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
      }
    }
  }
}

