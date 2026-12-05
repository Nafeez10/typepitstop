export interface IIdGenerator {
  generateUuid(): string;
  generateRoomCode(): string;
  generateRandomHex(byteLength: number): string;
}

