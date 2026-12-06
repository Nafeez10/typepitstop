import { useId, useMemo, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useContainerWidth } from '@/hooks/useContainerWidth';
import type { TypingResultRecord } from '@/types';

interface Props {
  results: TypingResultRecord[];
}

interface PlotPoint {
  coordX: number;
  coordY: number;
}

const buildSplinePath = (points: readonly PlotPoint[], minY: number, maxY: number): string => {
  if (points.length === 0) {
    return '';
  }
  const firstPoint = points[0]!;
  if (points.length === 1) {
    return `M ${firstPoint.coordX.toFixed(1)} ${firstPoint.coordY.toFixed(1)}`;
  }

  const commands: string[] = [
    `M ${firstPoint.coordX.toFixed(1)} ${firstPoint.coordY.toFixed(1)}`,
  ];
  const clampY = (value: number): number => Math.min(maxY, Math.max(minY, value));

  for (let index = 0; index < points.length - 1; index += 1) {
    const prevPoint = points[Math.max(0, index - 1)]!;
    const currentPoint = points[index]!;
    const nextPoint = points[index + 1]!;
    const afterNextPoint = points[Math.min(points.length - 1, index + 2)]!;

    const controlOneX = currentPoint.coordX + (nextPoint.coordX - prevPoint.coordX) / 6;
    const controlOneY = clampY(currentPoint.coordY + (nextPoint.coordY - prevPoint.coordY) / 6);
    const controlTwoX = nextPoint.coordX - (afterNextPoint.coordX - currentPoint.coordX) / 6;
    const controlTwoY = clampY(nextPoint.coordY - (afterNextPoint.coordY - currentPoint.coordY) / 6);

    commands.push(
      `C ${controlOneX.toFixed(1)} ${controlOneY.toFixed(1)}, ${controlTwoX.toFixed(1)} ${controlTwoY.toFixed(1)}, ${nextPoint.coordX.toFixed(1)} ${nextPoint.coordY.toFixed(1)}`,
    );
  }

  return commands.join(' ');
};

const WpmHistoryChart = ({ results }: Props) => {
  const gradientId = useId();
  const { containerRef, width: containerWidth } = useContainerWidth(860);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const orderedResults = useMemo(() => [...results].reverse(), [results]);

  const geometry = useMemo(() => {
    if (orderedResults.length < 2) {
      return null;
    }

    const svgWidth = containerWidth;
    const svgHeight = 176;
    const paddingLeft = 40;
    const paddingRight = 16;
    const paddingTop = 16;
    const paddingBottom = 26;
    const plotWidth = svgWidth - paddingLeft - paddingRight;
    const plotHeight = svgHeight - paddingTop - paddingBottom;
    const baselineY = paddingTop + plotHeight;

    const highestWpm = Math.max(
      60,
      ...orderedResults.map((record) => Math.max(record.wpm, record.rawWpm)),
    );
    const maxSpeed = Math.ceil(highestWpm / 25) * 25;

    const toCoordX = (index: number): number =>
      paddingLeft + (index / Math.max(1, orderedResults.length - 1)) * plotWidth;
    const toCoordY = (speed: number): number =>
      baselineY - (Math.max(0, speed) / maxSpeed) * plotHeight;

    const wpmPoints: PlotPoint[] = orderedResults.map((record, index) => ({
      coordX: toCoordX(index),
      coordY: toCoordY(record.wpm),
    }));
    const rawPoints: PlotPoint[] = orderedResults.map((record, index) => ({
      coordX: toCoordX(index),
      coordY: toCoordY(record.rawWpm),
    }));

    const wpmPath = buildSplinePath(wpmPoints, paddingTop, baselineY);
    const rawPath = buildSplinePath(rawPoints, paddingTop, baselineY);
    const firstX = wpmPoints[0]!.coordX;
    const lastX = wpmPoints[wpmPoints.length - 1]!.coordX;
    const areaPath = `${wpmPath} L ${lastX.toFixed(1)} ${baselineY.toFixed(1)} L ${firstX.toFixed(1)} ${baselineY.toFixed(1)} Z`;

    return {
      svgWidth,
      svgHeight,
      paddingLeft,
      paddingRight,
      paddingTop,
      plotHeight,
      baselineY,
      maxSpeed,
      wpmPoints,
      wpmPath,
      rawPath,
      areaPath,
    };
  }, [orderedResults, containerWidth]);

  if (!geometry) {
    return null;
  }

  const {
    svgWidth,
    svgHeight,
    paddingLeft,
    paddingRight,
    paddingTop,
    plotHeight,
    baselineY,
    maxSpeed,
    wpmPoints,
    wpmPath,
    rawPath,
    areaPath,
  } = geometry;

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0) {
      return;
    }
    const relativeX = ((event.clientX - rect.left) / rect.width) * svgWidth;
    let closestIndex = 0;
    let smallestDistance = Number.POSITIVE_INFINITY;

    for (let index = 0; index < wpmPoints.length; index += 1) {
      const distance = Math.abs(wpmPoints[index]!.coordX - relativeX);
      if (distance < smallestDistance) {
        smallestDistance = distance;
        closestIndex = index;
      }
    }
    setHoveredIndex(closestIndex);
  };

  const activeRecord = hoveredIndex !== null ? orderedResults[hoveredIndex] ?? null : null;
  const activeCoord = hoveredIndex !== null ? wpmPoints[hoveredIndex] ?? null : null;
  const tooltipOnLeft = activeCoord ? activeCoord.coordX > svgWidth * 0.7 : false;

  return (
    <div className="relative rounded-xl border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] p-5 select-none">
      <div className="mb-3 flex items-center justify-between text-xs text-[var(--tp-subtext)]">
        <span className="font-semibold uppercase tracking-wider">Recent WPM Progression</span>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--tp-accent)]" />
            WPM
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--tp-subtext)]" />
            Raw
          </span>
        </div>
      </div>

      <div ref={containerRef} className="w-full">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label="Recent typing WPM history chart"
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHoveredIndex(null)}
          className="h-44 w-full cursor-crosshair overflow-visible"
        >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--tp-accent)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--tp-accent)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((ratio) => {
          const tickY = baselineY - plotHeight * ratio;
          return (
            <g key={ratio}>
              <line
                x1={paddingLeft}
                x2={svgWidth - paddingRight}
                y1={tickY}
                y2={tickY}
                stroke="var(--tp-border)"
              />
              <text
                x={paddingLeft - 8}
                y={tickY + 3.5}
                textAnchor="end"
                fill="var(--tp-subtext)"
                fontSize="10"
                className="font-mono-typing"
              >
                {Math.round(maxSpeed * ratio)}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path
          d={rawPath}
          fill="none"
          stroke="var(--tp-subtext)"
          strokeOpacity="0.55"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <path
          d={wpmPath}
          fill="none"
          stroke="var(--tp-accent)"
          strokeWidth="2.25"
          strokeLinecap="round"
        />

        {wpmPoints.map((coord, index) => (
          <circle
            key={orderedResults[index]!.id}
            cx={coord.coordX}
            cy={coord.coordY}
            r={hoveredIndex === index ? 4.5 : 2.5}
            fill={hoveredIndex === index ? 'var(--tp-accent)' : 'var(--tp-bg)'}
            stroke="var(--tp-accent)"
            strokeWidth="1.75"
          />
        ))}
        </svg>
      </div>

      {activeRecord && activeCoord && (
        <div
          style={{
            left: `${(activeCoord.coordX / svgWidth) * 100}%`,
            transform: tooltipOnLeft ? 'translate(-108%, 0)' : 'translate(10%, 0)',
          }}
          className="pointer-events-none absolute top-10 z-10 min-w-32 rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)]/95 px-3 py-2 font-mono-typing text-[11px] shadow-xl"
        >
          <p className="mb-1 text-[var(--tp-subtext)]">
            {activeRecord.mode} {activeRecord.modeValue}
          </p>
          <p className="flex justify-between text-[var(--tp-accent)]">
            <span>wpm</span>
            <strong>{Math.round(activeRecord.wpm)}</strong>
          </p>
          <p className="flex justify-between text-[var(--tp-text)]">
            <span>acc</span>
            <span>{activeRecord.accuracy.toFixed(1)}%</span>
          </p>
        </div>
      )}
    </div>
  );
};

export default WpmHistoryChart;

