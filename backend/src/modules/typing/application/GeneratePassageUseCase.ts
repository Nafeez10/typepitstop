import type { IClock } from '../../../shared/domain/IClock';
import type { IIdGenerator } from '../../../shared/domain/IIdGenerator';
import type { PassageAttempt } from '../domain/entities/TypingResult';
import type { IPassageAttemptStore } from '../domain/ports/typing.ports';
import type { IWordGenerator } from '../domain/strategies/WordGenerator';

export interface GeneratePassageInput {
  userId: string | null;
  mode: 'time' | 'words' | 'quote';
  modeValue: number;
  punctuation: boolean;
  numbers: boolean;
}

export interface GeneratePassageOutput {
  passageToken: string | null;
  words: string[];
  mode: 'time' | 'words' | 'quote';
  modeValue: number;
  punctuation: boolean;
  numbers: boolean;
}

const PASSAGE_TTL_SECONDS = 15 * 60;

export class GeneratePassageUseCase {
  constructor(
    private readonly randomWordGenerator: IWordGenerator,
    private readonly quoteGenerator: IWordGenerator,
    private readonly passageAttemptStore: IPassageAttemptStore,
    private readonly clock: IClock,
    private readonly idGenerator: IIdGenerator,
  ) {}

  public async execute(input: GeneratePassageInput): Promise<GeneratePassageOutput> {
    const generator = input.mode === 'quote' ? this.quoteGenerator : this.randomWordGenerator;
    const words = generator.generate({
      mode: input.mode,
      modeValue: input.modeValue,
      punctuation: input.punctuation,
      numbers: input.numbers,
    });

    const expectedChars = words.join(' ').length;
    let passageToken: string | null = null;

    if (input.userId) {
      passageToken = this.idGenerator.generateRandomHex(24);
      const attempt: PassageAttempt = {
        attemptId: this.idGenerator.generateUuid(),
        userId: input.userId,
        mode: input.mode,
        modeValue: input.modeValue,
        punctuation: input.punctuation,
        numbers: input.numbers,
        wordCount: words.length,
        expectedChars,
        issuedAtMs: this.clock.nowMs(),
      };
      await this.passageAttemptStore.saveAttempt(passageToken, attempt, PASSAGE_TTL_SECONDS);
    }

    return {
      passageToken,
      words,
      mode: input.mode,
      modeValue: input.modeValue,
      punctuation: input.punctuation,
      numbers: input.numbers,
    };
  }
}
