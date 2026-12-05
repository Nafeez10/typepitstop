import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { AuthError } from '../../../../shared/domain/AppError';
import type { AccessTokenPayload, ITokenProvider } from '../../domain/ports/auth.ports';

export interface JwtConfig {
  secret: string;
  issuer: string;
  audience: string;
  accessTokenTtlSeconds: number;
}

export class JwtTokenProvider implements ITokenProvider {
  constructor(private readonly config: JwtConfig) {}

  public signAccessToken(payload: { userId: string; username: string }): string {
    return jwt.sign(
      {
        username: payload.username,
        tokenType: 'access',
      },
      this.config.secret,
      {
        algorithm: 'HS256',
        subject: payload.userId,
        issuer: this.config.issuer,
        audience: this.config.audience,
        expiresIn: this.config.accessTokenTtlSeconds,
      },
    );
  }

  public verifyAccessToken(token: string): AccessTokenPayload {
    try {
      const decoded = jwt.verify(token, this.config.secret, {
        algorithms: ['HS256'],
        issuer: this.config.issuer,
        audience: this.config.audience,
      });

      if (
        typeof decoded !== 'object' ||
        decoded === null ||
        typeof decoded.sub !== 'string' ||
        typeof decoded.username !== 'string' ||
        decoded.tokenType !== 'access'
      ) {
        throw new AuthError('Invalid access token claims', 'INVALID_ACCESS_TOKEN');
      }

      return {
        sub: decoded.sub,
        username: decoded.username,
        tokenType: 'access',
      };
    } catch (error) {
      if (error instanceof AuthError) {
        throw error;
      }
      throw new AuthError('Access token is invalid or expired', 'INVALID_ACCESS_TOKEN');
    }
  }

  public hashOpaqueToken(rawToken: string): string {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  }
}

