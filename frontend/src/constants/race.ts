export interface RacerColorToken {
  label: string;
  hex: string;
  softHex: string;
}

export const RACER_SEAT_COLORS: readonly RacerColorToken[] = [
  { label: 'Amber', hex: '#f59e0b', softHex: 'rgba(245, 158, 11, 0.18)' },
  { label: 'Cyan', hex: '#22d3ee', softHex: 'rgba(34, 211, 238, 0.18)' },
  { label: 'Rose', hex: '#fb7185', softHex: 'rgba(251, 113, 133, 0.18)' },
  { label: 'Emerald', hex: '#34d399', softHex: 'rgba(52, 211, 153, 0.18)' },
];

export const getRacerColor = (seatIndex: number): RacerColorToken =>
  RACER_SEAT_COLORS[seatIndex % RACER_SEAT_COLORS.length]!;

