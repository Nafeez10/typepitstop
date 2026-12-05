import argon2 from 'argon2';
import type { IPasswordHasher } from '../../domain/ports/auth.ports';

export class Argon2PasswordHasher implements IPasswordHasher {
  public async hash(plainPassword: string): Promise<string> {
    return argon2.hash(plainPassword, {
      type: argon2.argon2id,
      memoryCost: 65_536,
      timeCost: 3,
      parallelism: 1,
    });
  }

  public async verify(passwordHash: string, plainPassword: string): Promise<boolean> {
    try {
      return await argon2.verify(passwordHash, plainPassword);
    } catch {
      return false;
    }
  }
}

