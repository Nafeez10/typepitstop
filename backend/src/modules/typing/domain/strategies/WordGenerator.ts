export interface WordGenerationOptions {
  mode: 'time' | 'words' | 'quote' | 'race';
  modeValue: number;
  punctuation: boolean;
  numbers: boolean;
}

export interface IWordGenerator {
  generate(options: WordGenerationOptions): string[];
}

export class RandomWordsGenerator implements IWordGenerator {
  constructor(private readonly wordBank: readonly string[]) {}

  public generate(options: WordGenerationOptions): string[] {
    const targetCount =
      options.mode === 'time' ? Math.max(80, Math.ceil(options.modeValue * 2.5)) : options.modeValue;
    const words: string[] = [];

    for (let index = 0; index < targetCount; index += 1) {
      let chosenWord = this.pickRandomWord();
      if (words.length > 0 && chosenWord === words[words.length - 1]) {
        chosenWord = this.pickRandomWord();
      }
      words.push(chosenWord);
    }

    return words;
  }

  private pickRandomWord(): string {
    const randomIndex = Math.floor(Math.random() * this.wordBank.length);
    return this.wordBank[randomIndex] ?? 'speed';
  }
}

export class QuoteGenerator implements IWordGenerator {
  constructor(private readonly quotes: readonly string[]) {}

  public generate(options: WordGenerationOptions): string[] {
    const filteredQuotes = this.quotes.filter((quote) => {
      const length = quote.split(/\s+/).length;
      if (options.modeValue <= 25) return length <= 30;
      if (options.modeValue <= 50) return length > 20 && length <= 60;
      return length > 40;
    });

    const pool = filteredQuotes.length > 0 ? filteredQuotes : this.quotes;
    const randomQuote = pool[Math.floor(Math.random() * pool.length)] ?? 'Type fast and stay smooth.';
    return randomQuote.trim().split(/\s+/);
  }
}

export class ModifiersWordGenerator implements IWordGenerator {
  private static readonly TRAILING_PUNCTUATION = [',', '.', ',', '.', ';', '!', '?'];

  constructor(private readonly baseGenerator: IWordGenerator) {}

  public generate(options: WordGenerationOptions): string[] {
    const words = this.baseGenerator.generate(options);
    if (!options.punctuation && !options.numbers) {
      return words;
    }

    let shouldCapitalizeNext = options.punctuation;

    return words.map((word, index) => {
      let transformedWord = word;

      if (options.numbers && index > 0 && index % 9 === 0) {
        transformedWord = String(Math.floor(10 + Math.random() * 990));
      }

      if (options.punctuation) {
        if (shouldCapitalizeNext && /^[a-z]/.test(transformedWord)) {
          transformedWord = transformedWord.charAt(0).toUpperCase() + transformedWord.slice(1);
          shouldCapitalizeNext = false;
        }

        if (index > 0 && index % 7 === 0) {
          const punctuation =
            ModifiersWordGenerator.TRAILING_PUNCTUATION[
              index % ModifiersWordGenerator.TRAILING_PUNCTUATION.length
            ] ?? '.';
          transformedWord = `${transformedWord}${punctuation}`;
          if (punctuation === '.' || punctuation === '!' || punctuation === '?') {
            shouldCapitalizeNext = true;
          }
        }
      }

      return transformedWord;
    });
  }
}

