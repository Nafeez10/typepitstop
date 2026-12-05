import { memo } from 'react';
import InWordsPlayerMarkers from '@/components/race/InWordsPlayerMarkers';

interface Props {
  word: string;
  wordIndex: number;
  typedValue: string;
  isCompleted: boolean;
  showInlineOpponents: boolean;
}

const WordTokenBase = ({
  word,
  wordIndex,
  typedValue,
  isCompleted,
  showInlineOpponents,
}: Props) => {
  const extraCharacters = typedValue.length > word.length ? typedValue.slice(word.length) : '';
  const hasWordError = isCompleted && typedValue !== word;

  return (
    <span
      data-word-index={wordIndex}
      className={`relative mr-[0.58em] inline-flex leading-[2.75rem] ${
        hasWordError ? 'underline decoration-[var(--tp-error)] decoration-2 underline-offset-4' : ''
      }`}
    >
      {showInlineOpponents && (
        <InWordsPlayerMarkers wordIndex={wordIndex} wordLength={word.length} />
      )}

      {word.split('').map((expectedChar, charIndex) => {
        const typedChar = typedValue[charIndex];
        let colorClass = 'text-[var(--tp-subtext)]';
        if (typedChar !== undefined) {
          colorClass =
            typedChar === expectedChar ? 'text-[var(--tp-text)]' : 'text-[var(--tp-error)]';
        }

        return (
          <span key={charIndex} data-char-index={charIndex} className={colorClass}>
            {expectedChar}
          </span>
        );
      })}

      {extraCharacters.split('').map((extraChar, extraIndex) => (
        <span
          key={`extra-${extraIndex}`}
          data-char-index={word.length + extraIndex}
          className="text-[var(--tp-error)] opacity-85"
        >
          {extraChar}
        </span>
      ))}
    </span>
  );
};

const WordToken = memo(WordTokenBase);

export default WordToken;
