import { useId, useMemo, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useContainerWidth } from '@/hooks/useContainerWidth';
import type { WpmTimelinePoint } from '@/types';

interface Props {
  timeline: WpmTimelinePoint[];
}

interface PlotPoint {
  coordX: number;
  coordY: number;
}

const buildSmoothSplinePath = (
  points: readonly PlotPoint[],
  minY: number,
  maxY: number,
): string => {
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
    const controlOneY = clampY(
      currentPoint.coordY + (nextPoint.coordY - prevPoint.coordY) / 6,
    );
    const controlTwoX = nextPoint.coordX - (afterNextPoint.coordX - currentPoint.coordX) / 6;
    const controlTwoY = clampY(
      nextPoint.coordY - (afterNextPoint.coordY - currentPoint.coordY) / 6,
    );

    commands.push(
      `C ${controlOneX.toFixed(1)} ${controlOneY.toFixed(1)}, ${controlTwoX.toFixed(1)} ${controlTwoY.toFixed(1)}, ${nextPoint.coordX.toFixed(1)} ${nextPoint.coordY.toFixed(1)}`,
    );
  }

  return commands.join(' ');
};

const WpmTimelineChart = ({ timeline }: Props) => {
  const gradientId = useId();
  const { containerRef, width: containerWidth } = useContainerWidth(860);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const chartGeometry = useMemo(() => {
    if (timeline.length === 0) {
      return null;
    }

    const svgWidth = containerWidth;
    const svgHeight = 224;
    const paddingLeft = 44;
    const paddingRight = 40;
    const paddingTop = 16;
    const paddingBottom = 30;
    const plotWidth = svgWidth - paddingLeft - paddingRight;
    const plotHeight = svgHeight - paddingTop - paddingBottom;
    const baselineY = paddingTop + plotHeight;

    const highestObservedWpm = Math.max(
      40,
      ...timeline.map((point) => Math.max(point.wpm, point.rawWpm)),
    );
    const speedStep = highestObservedWpm <= 60 ? 20 : highestObservedWpm <= 120 ? 30 : 40;
    const maxSpeed = Math.ceil(highestObservedWpm / speedStep) * speedStep;

    const highestErrors = Math.max(1, ...timeline.map((point) => point.errors));
    const maxErrors = Math.max(3, highestErrors);

    const firstSecond = timeline[0]?.second ?? 1;
    const lastSecond = timeline[timeline.length - 1]?.second ?? 1;
    const secondSpan = Math.max(1, lastSecond - firstSecond);

    const toCoordX = (second: number): number =>
      timeline.length === 1
        ? paddingLeft + plotWidth / 2
        : paddingLeft + ((second - firstSecond) / secondSpan) * plotWidth;

    const toWpmY = (speed: number): number =>
      baselineY - (Math.max(0, speed) / maxSpeed) * plotHeight;

    const toErrorY = (errorCount: number): number =>
      baselineY - (Math.max(0, errorCount) / maxErrors) * plotHeight;

    const wpmPoints: PlotPoint[] = timeline.map((point) => ({
      coordX: toCoordX(point.second),
      coordY: toWpmY(point.wpm),
    }));

    const rawPoints: PlotPoint[] = timeline.map((point) => ({
      coordX: toCoordX(point.second),
      coordY: toWpmY(point.rawWpm),
    }));

    const wpmPath = buildSmoothSplinePath(wpmPoints, paddingTop, baselineY);
    const rawPath = buildSmoothSplinePath(rawPoints, paddingTop, baselineY);

    const firstCoordX = wpmPoints[0]!.coordX;
    const lastCoordX = wpmPoints[wpmPoints.length - 1]!.coordX;
    const areaPath =
      timeline.length > 1
        ? `${wpmPath} L ${lastCoordX.toFixed(1)} ${baselineY.toFixed(1)} L ${firstCoordX.toFixed(1)} ${baselineY.toFixed(1)} Z`
        : '';

    const yTickRatios = [0, 0.33, 0.66, 1];
    const xLabelStride = Math.max(1, Math.ceil(timeline.length / 10));

    return {
      svgWidth,
      svgHeight,
      paddingLeft,
      paddingRight,
      paddingTop,
      paddingBottom,
      plotWidth,
      plotHeight,
      baselineY,
      maxSpeed,
      maxErrors,
      wpmPoints,
      rawPoints,
      wpmPath,
      rawPath,
      areaPath,
      yTickRatios,
      xLabelStride,
      toErrorY,
    };
  }, [timeline, containerWidth]);

  if (!chartGeometry) {
    return (
      <div className="flex h-56 items-center justify-center rounded-lg bg-[var(--tp-bg-subtle)]/60 text-xs text-[var(--tp-subtext)]">
        Timeline chart available once at least 1 second is recorded
      </div>
    );
  }

  const {
    svgWidth,
    svgHeight,
    paddingLeft,
    paddingRight,
    paddingTop,
    plotWidth,
    plotHeight,
    baselineY,
    maxSpeed,
    maxErrors,
    wpmPoints,
    rawPoints,
    wpmPath,
    rawPath,
    areaPath,
    yTickRatios,
    xLabelStride,
    toErrorY,
  } = chartGeometry;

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

  const activePoint = hoveredIndex !== null ? timeline[hoveredIndex] ?? null : null;
  const activeWpmCoord = hoveredIndex !== null ? wpmPoints[hoveredIndex] ?? null : null;
  const activeRawCoord = hoveredIndex !== null ? rawPoints[hoveredIndex] ?? null : null;
  const tooltipOnLeft = activeWpmCoord ? activeWpmCoord.coordX > svgWidth * 0.65 : false;

  return (
    <div ref={containerRef} className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        role="img"
        aria-label="Words per minute over time chart"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoveredIndex(null)}
        className="h-56 w-full cursor-crosshair overflow-visible"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--tp-accent)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--tp-accent)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines & dual axis labels */}
        {yTickRatios.map((ratio) => {
          const tickY = baselineY - plotHeight * ratio;
          const speedLabel = Math.round(maxSpeed * ratio);
          const errorLabel = Math.round(maxErrors * ratio);

          return (
            <g key={ratio}>
              <line
                x1={paddingLeft}
                x2={svgWidth - paddingRight}
                y1={tickY}
                y2={tickY}
                stroke="var(--tp-border)"
                strokeWidth="1"
              />
              <text
                x={paddingLeft - 8}
                y={tickY + 3.5}
                textAnchor="end"
                fill="var(--tp-subtext)"
                fontSize="10"
                className="font-mono-typing"
              >
                {speedLabel}
              </text>
              <text
                x={svgWidth - paddingRight + 8}
                y={tickY + 3.5}
                textAnchor="start"
                fill="var(--tp-subtext)"
                fontSize="10"
                className="font-mono-typing"
              >
                {errorLabel}
              </text>
            </g>
          );
        })}

        {/* Vertical axis titles */}
        <text
          x={11}
          y={paddingTop + plotHeight / 2}
          textAnchor="middle"
          transform={`rotate(-90, 11, ${paddingTop + plotHeight / 2})`}
          fill="var(--tp-subtext)"
          fontSize="10"
        >
          Words per Minute
        </text>
        <text
          x={svgWidth - 10}
          y={paddingTop + plotHeight / 2}
          textAnchor="middle"
          transform={`rotate(90, ${svgWidth - 10}, ${paddingTop + plotHeight / 2})`}
          fill="var(--tp-subtext)"
          fontSize="10"
        >
          Errors
        </text>

        {/* Vertical subtle gridlines & bottom seconds ticks */}
        {timeline.map((point, index) => {
          if (index % xLabelStride !== 0 && index !== timeline.length - 1) {
            return null;
          }
          const coordX = wpmPoints[index]!.coordX;
          return (
            <g key={`x-${point.second}`}>
              <line
                x1={coordX}
                x2={coordX}
                y1={paddingTop}
                y2={baselineY}
                stroke="var(--tp-border)"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <text
                x={coordX}
                y={baselineY + 16}
                textAnchor="middle"
                fill="var(--tp-subtext)"
                fontSize="10"
                className="font-mono-typing"
              >
                {point.second}
              </text>
            </g>
          );
        })}

        {/* Shaded area under Net WPM spline */}
        {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

        {/* Dashed Raw WPM spline */}
        <path
          d={rawPath}
          fill="none"
          stroke="var(--tp-subtext)"
          strokeOpacity="0.65"
          strokeWidth="1.75"
          strokeDasharray="4 4"
        />

        {/* Smooth Net WPM spline */}
        <path
          d={wpmPath}
          fill="none"
          stroke="var(--tp-accent)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Error 'x' markers on right Y-axis scale */}
        {timeline.map((point, index) => {
          if (point.errors <= 0) {
            return null;
          }
          const markerX = wpmPoints[index]!.coordX;
          const markerY = toErrorY(point.errors);
          return (
            <g key={`err-${point.second}`} transform={`translate(${markerX}, ${markerY})`}>
              <path
                d="M -3.5 -3.5 L 3.5 3.5 M 3.5 -3.5 L -3.5 3.5"
                stroke="var(--tp-error)"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {/* Subtle dots for Net WPM */}
        {wpmPoints.map((coord, index) => (
          <circle
            key={`dot-${timeline[index]!.second}`}
            cx={coord.coordX}
            cy={coord.coordY}
            r={hoveredIndex === index ? 4.5 : 2.2}
            fill={hoveredIndex === index ? 'var(--tp-accent)' : 'var(--tp-bg)'}
            stroke="var(--tp-accent)"
            strokeWidth="1.75"
          />
        ))}

        {/* Interactive crosshair */}
        {activeWpmCoord && activeRawCoord && (
          <g pointerEvents="none">
            <line
              x1={activeWpmCoord.coordX}
              x2={activeWpmCoord.coordX}
              y1={paddingTop}
              y2={baselineY}
              stroke="var(--tp-subtext)"
              strokeDasharray="2 3"
              strokeWidth="1"
            />
            <circle
              cx={activeRawCoord.coordX}
              cy={activeRawCoord.coordY}
              r="3.5"
              fill="var(--tp-bg)"
              stroke="var(--tp-subtext)"
              strokeWidth="1.75"
            />
          </g>
        )}
      </svg>

      {/* Interactive Hover Tooltip */}
      {activePoint && activeWpmCoord && (
        <div
          style={{
            left: `${(activeWpmCoord.coordX / svgWidth) * 100}%`,
            transform: tooltipOnLeft ? 'translate(-108%, 0)' : 'translate(10%, 0)',
          }}
          className="pointer-events-none absolute top-2 z-10 min-w-28 rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)]/95 px-3 py-2 font-mono-typing text-[11px] shadow-xl backdrop-blur-xs"
        >
          <p className="mb-1 text-[var(--tp-subtext)]">second {activePoint.second}s</p>
          <p className="flex items-center justify-between gap-3 text-[var(--tp-accent)]">
            <span>wpm</span>
            <strong>{Math.round(activePoint.wpm)}</strong>
          </p>
          <p className="flex items-center justify-between gap-3 text-[var(--tp-text)]">
            <span>raw</span>
            <span>{Math.round(activePoint.rawWpm)}</span>
          </p>
          {activePoint.errors > 0 && (
            <p className="flex items-center justify-between gap-3 text-[var(--tp-error)]">
              <span>errors</span>
              <span>{activePoint.errors}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default WpmTimelineChart;
