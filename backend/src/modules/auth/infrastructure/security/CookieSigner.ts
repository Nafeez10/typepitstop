import crypto from 'node:crypto';
import type { CookieSignerPort } from '../../application/ResolveGuestSessionUseCase';

export class CookieSigner implements CookieSignerPort {
  constructor(private readonly secret: string) {}

  public sign(value: string): string {
    const signature = this.computeSignature(value);
    return `${value}.${signature}`;
  }

  public verify(signedValue: string): string | null {
    const separatorIndex = signedValue.lastIndexOf('.');
    if (separatorIndex <= 0) {
      return null;
    }

    const rawValue = signedValue.slice(0, separatorIndex);
    const providedSignature = signedValue.slice(separatorIndex + 1);
    const expectedSignature = this.computeSignature(rawValue);

    const providedBuffer = Buffer.from(providedSignature, 'utf8');
    const expectedBuffer = Buffer.from(expectedSignature, 'utf8');

    if (providedBuffer.length !== expectedBuffer.length) {
      return null;
    }

    const signaturesMatch = crypto.timingSafeEqual(providedBuffer, expectedBuffer);
    return signaturesMatch ? rawValue : null;
  }

  private computeSignature(value: string): string {
    return crypto.createHmac('sha256', this.secret).update(value).digest('base64url');
  }
}

