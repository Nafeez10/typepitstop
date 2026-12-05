import { getRacerColor } from '@/constants/race';
import { useOpponentsAtWord } from '@/hooks/useRaceTickStore';
import { getInitials } from '@/utils/user';

interface Props {
  wordIndex: number;
  wordLength: number;
}

const InWordsPlayerMarkers = ({ wordIndex, wordLength }: Props) => {
  const opponentsAtWord = useOpponentsAtWord(wordIndex);

  if (opponentsAtWord.length === 0) {
    return null;
  }

  const safeDenominator = Math.max(wordLength, 1);

  return (
    <span aria-hidden="true" className="pointer-events-none select-none">
      {opponentsAtWord.map((opponent, stackIndex) => {
        const racerColor = getRacerColor(opponent.seatIndex);
        const clampedCharIndex = Math.min(opponent.charIndex, safeDenominator);
        const leftPercentage = (clampedCharIndex / safeDenominator) * 100;
        const badgeTopOffset = -18 - stackIndex * 14;

        return (
          <span
            key={opponent.playerKey}
            style={{
              left: `${leftPercentage}%`,
              borderColor: racerColor.hex,
            }}
            className="absolute top-0.5 bottom-0.5 z-10 border-l-2 transition-all duration-75"
          >
            <span
              style={{
                top: `${badgeTopOffset}px`,
                backgroundColor: racerColor.hex,
                color: '#111114',
              }}
              className="absolute -left-2.5 rounded px-1 py-0 text-[9px] font-bold leading-[13px] whitespace-nowrap shadow-sm"
            >
              {getInitials(opponent.displayName)}
            </span>
          </span>
        );
      })}
    </span>
  );
};

export default InWordsPlayerMarkers;

