import crypto from 'node:crypto';
import type { IIdGenerator } from '../domain/IIdGenerator';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_LENGTH = 6;

export class CryptoIdGenerator implements IIdGenerator {
  public generateUuid(): string {
    return crypto.randomUUID();
  }

  public generateRoomCode(): string {
    const randomBytes = crypto.randomBytes(ROOM_CODE_LENGTH);
    let roomCode = '';
    for (let byteIndex = 0; byteIndex < ROOM_CODE_LENGTH; byteIndex += 1) {
      const randomByte = randomBytes[byteIndex] ?? 0;
      const alphabetIndex = randomByte % ROOM_CODE_ALPHABET.length;
      roomCode += ROOM_CODE_ALPHABET[alphabetIndex];
    }
    return roomCode;
  }

  public generateRandomHex(byteLength: number): string {
    return crypto.randomBytes(byteLength).toString('hex');
  }
}
