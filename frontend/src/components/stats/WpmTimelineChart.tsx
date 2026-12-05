import type { WpmTimelinePoint } from '@/types';

interface Props {
  timeline: WpmTimelinePoint[];
}

const WpmTimelineChart = ({ timeline }: Props) => {
  if (timeline.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] text-xs text-[var(--tp-subtext)]">
        Timeline chart available once at least 1 second is recorded
      </div>
    );
  }

  const width = 640;
  const height = 180;
  const paddingX = 34;
  const paddingY = 20;
  const plotWidth = width - paddingX * 2;
  const plotHeight = height - paddingY * 2;

  const maxSpeed = Math.max(
    60,
    ...timeline.map((point) => Math.max(point.wpm, point.rawWpm)),
  );
  const maxSecond = Math.max(1, timeline[timeline.length - 1]?.second ?? 1);

  const scaleX = (second: number): number =>
    paddingX + (timeline.length === 1 ? plotWidth / 2 : (second / maxSecond) * plotWidth);
  const scaleY = (speed: number): number =>
    paddingY + plotHeight - (speed / maxSpeed) * plotHeight;

  const wpmPoints = timeline
    .map((point) => `${scaleX(point.second).toFixed(1)},${scaleY(point.wpm).toFixed(1)}`)
    .join(' ');
  const rawPoints = timeline
    .map((point) => `${scaleX(point.second).toFixed(1)},${scaleY(point.rawWpm).toFixed(1)}`)
    .join(' ');

  return (
    <div className="w-full rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-3">
      <div className="mb-2 flex items-center justify-between text-xs text-[var(--tp-subtext)]">
        <span>WPM Progression</span>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--tp-accent)]" />
            WPM
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--tp-subtext)]" />
            Raw
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--tp-error)]" />
            Errors
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Words per minute over time chart"
        className="h-44 w-full overflow-visible"
      >
        {[0, 0.5, 1].map((ratio) => {
          const yCoord = paddingY + plotHeight * (1 - ratio);
          const labelValue = Math.round(maxSpeed * ratio);
          return (
            <g key={ratio}>
              <line
                x1={paddingX}
                x2={width - paddingX}
                y1={yCoord}
                y2={yCoord}
                stroke="var(--tp-border)"
                strokeDasharray="3 3"
              />
              <text
                x={paddingX - 8}
                y={yCoord + 4}
                textAnchor="end"
                fill="var(--tp-subtext)"
                fontSize="10"
              >
                {labelValue}
              </text>
            </g>
          );
        })}

        <polyline
          fill="none"
          stroke="var(--tp-subtext)"
          strokeWidth="2"
          strokeDasharray="4 4"
          points={rawPoints}
        />
        <polyline
          fill="none"
          stroke="var(--tp-accent)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={wpmPoints}
        />

        {timeline.map((point) => (
          <g key={point.second}>
            <circle
              cx={scaleX(point.second)}
              cy={scaleY(point.wpm)}
              r="3"
              fill="var(--tp-accent)"
            />
            {point.errors > 0 && (
              <circle
                cx={scaleX(point.second)}
                cy={height - 8}
                r="3"
                fill="var(--tp-error)"
              />
            )}
          </g>
        ))}
      </svg>
    </div>
  );
};

export default WpmTimelineChart;

