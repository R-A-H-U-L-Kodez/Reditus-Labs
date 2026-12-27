import React, { useEffect, useId, useMemo, useRef, useState } from 'react';

export interface RangeBandPoint {
  label: string;
  fullLabel?: string;
  high: number;
  low: number;
}

export interface RangeBandChartProps {
  data: RangeBandPoint[];
  title: string;
  caption?: string;
  highLabel?: string;
  lowLabel?: string;
  yAxisLabel?: string;
  formatValue?: (n: number) => string;
  formatAxis?: (n: number) => string;
  headerRight?: React.ReactNode;
  summary?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

interface Pt {
  x: number;
  y: number;
}

function defaultFormatValue(n: number) {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

function defaultFormatAxis(n: number) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${Math.round(n / 1000)}k`;
  return `₹${Math.round(n)}`;
}

function computeNiceBounds(rawMin: number, rawMax: number, targetTicks = 4) {
  const minVal = Math.min(rawMin, rawMax);
  const maxVal = Math.max(rawMin, rawMax);
  const span = Math.max(1, maxVal - minVal);
  const roughStep = span / targetTicks;
  const pow = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const frac = roughStep / pow;
  let niceFrac = 1;
  if (frac <= 1) niceFrac = 1;
  else if (frac <= 2) niceFrac = 2;
  else if (frac <= 2.5) niceFrac = 2.5;
  else if (frac <= 5) niceFrac = 5;
  else niceFrac = 10;
  const step = niceFrac * pow;
  const niceMin = Math.max(0, Math.floor((minVal - step * 0.25) / step) * step);
  const niceMax = Math.ceil((maxVal + step * 0.25) / step) * step;
  const ticks: number[] = [];
  for (let v = niceMin; v <= niceMax + step * 0.001; v += step) {
    ticks.push(Math.round(v));
  }
  return { niceMin, niceMax: ticks[ticks.length - 1] ?? niceMax, ticks };
}

function buildBandSegments(
  highPts: Pt[],
  lowPts: Pt[],
  highVals: number[],
  lowVals: number[]
): { path: string; isPositive: boolean }[] {
  const n = highPts.length;
  if (n < 2) return [];

  const segments: { path: string; isPositive: boolean }[] = [];

  for (let i = 0; i < n - 1; i++) {
    const h0 = highPts[i];
    const h1 = highPts[i + 1];
    const l0 = lowPts[i];
    const l1 = lowPts[i + 1];
    const d0 = highVals[i] - lowVals[i];
    const d1 = highVals[i + 1] - lowVals[i + 1];

    if ((d0 >= 0 && d1 >= 0) || (d0 <= 0 && d1 <= 0)) {
      const path = `M${h0.x.toFixed(2)},${h0.y.toFixed(2)} L${h1.x.toFixed(2)},${h1.y.toFixed(2)} L${l1.x.toFixed(2)},${l1.y.toFixed(2)} L${l0.x.toFixed(2)},${l0.y.toFixed(2)} Z`;
      segments.push({ path, isPositive: d0 + d1 >= 0 });
    } else {
      const t = d0 / (d0 - d1);
      const ix = h0.x + (h1.x - h0.x) * t;
      const iy = h0.y + (h1.y - h0.y) * t;
      segments.push({
        path: `M${h0.x.toFixed(2)},${h0.y.toFixed(2)} L${ix.toFixed(2)},${iy.toFixed(2)} L${l0.x.toFixed(2)},${l0.y.toFixed(2)} Z`,
        isPositive: d0 >= 0,
      });
      segments.push({
        path: `M${ix.toFixed(2)},${iy.toFixed(2)} L${h1.x.toFixed(2)},${h1.y.toFixed(2)} L${l1.x.toFixed(2)},${l1.y.toFixed(2)} Z`,
        isPositive: d1 >= 0,
      });
    }
  }

  return segments;
}

export const RangeBandChart: React.FC<RangeBandChartProps> = ({
  data,
  title,
  caption,
  highLabel = 'Revenue',
  lowLabel = 'Expenses',
  yAxisLabel,
  formatValue = defaultFormatValue,
  formatAxis = defaultFormatAxis,
  headerRight,
  summary,
  footer,
  className = '',
}) => {
  const gradId = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 680, height: 268 });
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    const root = document.documentElement;
    const syncTheme = () => setIsDark(root.classList.contains('dark'));
    syncTheme();
    const obs = new MutationObserver(syncTheme);
    obs.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        setSize({
          width: Math.max(280, Math.round(rect.width)),
          height: rect.width < 460 ? 228 : 268,
        });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const padLeft = yAxisLabel ? (size.width < 460 ? 60 : 72) : size.width < 460 ? 44 : 54;
  const padRight = 18;
  const padTop = 14;
  const padBottom = 34;

  const plotW = Math.max(100, size.width - padLeft - padRight);
  const plotH = Math.max(100, size.height - padTop - padBottom);

  const highColor = isDark ? '#45D1C2' : '#0F766E';
  const lowColor = isDark ? '#F6B95E' : '#D97706';
  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(17,30,34,0.08)';
  const axisTextColor = isDark ? '#9cb2b7' : '#5e7379';
  const titleTextColor = isDark ? '#cfe3e1' : '#52686e';

  const chart = useMemo(() => {
    if (!data.length) return null;
    const allVals = data.flatMap((d) => [d.high, d.low]);
    const { niceMin, niceMax, ticks } = computeNiceBounds(
      Math.min(...allVals),
      Math.max(...allVals),
      4
    );
    const range = Math.max(1, niceMax - niceMin);

    const xAt = (i: number) =>
      data.length === 1 ? padLeft + plotW / 2 : padLeft + (i / (data.length - 1)) * plotW;
    const yAt = (v: number) => padTop + plotH - ((v - niceMin) / range) * plotH;

    const highPts = data.map((d, i) => ({ x: xAt(i), y: yAt(d.high) }));
    const lowPts = data.map((d, i) => ({ x: xAt(i), y: yAt(d.low) }));

    const highPath = highPts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)},${p.y.toFixed(2)}`)
      .join(' ');
    const lowPath = lowPts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)},${p.y.toFixed(2)}`)
      .join(' ');

    const bandSegments = buildBandSegments(
      highPts,
      lowPts,
      data.map((d) => d.high),
      data.map((d) => d.low)
    );

    const maxXLabels = size.width < 460 ? 5 : size.width < 680 ? 6 : 8;
    const step = Math.max(1, Math.ceil((data.length - 1) / Math.max(1, maxXLabels - 1)));
    const xTickIndices: number[] = [];
    for (let i = 0; i < data.length; i += step) {
      xTickIndices.push(i);
    }
    if (xTickIndices[xTickIndices.length - 1] !== data.length - 1) {
      xTickIndices.push(data.length - 1);
    }

    return {
      ticks,
      yAt,
      xAt,
      highPts,
      lowPts,
      highPath,
      lowPath,
      bandSegments,
      xTickIndices,
    };
  }, [data, padLeft, padTop, plotW, plotH, size.width]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!data.length) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = e.clientX - rect.left - padLeft;
    const ratio = Math.max(0, Math.min(1, relX / Math.max(1, plotW)));
    const idx = Math.round(ratio * (data.length - 1));
    setActiveIndex(idx);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!data.length) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev === null ? 0 : Math.min(data.length - 1, prev + 1)
      );
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev === null ? data.length - 1 : Math.max(0, prev - 1)
      );
    } else if (e.key === 'Escape') {
      setActiveIndex(null);
    }
  };

  const activePoint =
    activeIndex !== null && chart && data[activeIndex]
      ? {
          datum: data[activeIndex],
          highPt: chart.highPts[activeIndex],
          lowPt: chart.lowPts[activeIndex],
        }
      : null;

  // Position tooltip smartly inside chart bounds
  const tooltipStyle = useMemo<React.CSSProperties>(() => {
    if (!activePoint) return {};
    const anchorX = activePoint.highPt.x;
    const placeLeft = anchorX > size.width * 0.62;
    const tipWidth = 186;
    const topPx = Math.max(
      8,
      Math.min(
        size.height - padBottom - 110,
        (activePoint.highPt.y + activePoint.lowPt.y) * 0.35 - 12
      )
    );
    const leftPx = placeLeft
      ? Math.max(8, anchorX - tipWidth - 14)
      : Math.max(8, Math.min(size.width - tipWidth - 8, anchorX + 14));
    return {
      top: `${topPx}px`,
      left: `${leftPx}px`,
    };
  }, [activePoint, size.width, size.height, padBottom]);

  return (
    <div
      className={`glass-panel rounded-[24px] p-6 flex flex-col justify-between gap-4 h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2A9D8F]/60 ${className}`}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onBlur={() => setActiveIndex(null)}
      aria-label={`${title} band area chart`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white leading-tight">
              {title}
            </h2>
            <div className="inline-flex items-center gap-3 text-[12px] font-medium text-[#52686e] dark:text-[#b4c6ca]">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                  style={{ backgroundColor: highColor }}
                />
                {highLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                  style={{ backgroundColor: lowColor }}
                />
                {lowLabel}
              </span>
            </div>
          </div>
          {caption && (
            <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7] mt-1">
              {caption}
            </p>
          )}
        </div>
        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </div>

      {/* Optional KPI summary row */}
      {summary && <div>{summary}</div>}

      {/* Responsive SVG Band Chart */}
      <div ref={containerRef} className="relative w-full flex-1 min-h-[228px] select-none">
        {chart && (
          <svg
            width={size.width}
            height={size.height}
            viewBox={`0 0 ${size.width} ${size.height}`}
            className="block w-full h-auto overflow-visible touch-pan-y cursor-crosshair"
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerMove}
            onPointerLeave={() => setActiveIndex(null)}
          >
            <defs>
              <linearGradient
                id={`band-pos-${gradId}`}
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1={padTop}
                x2="0"
                y2={padTop + plotH}
              >
                <stop offset="0%" stopColor={isDark ? '#2A9D8F' : '#0F766E'} stopOpacity={isDark ? 0.34 : 0.24} />
                <stop offset="100%" stopColor={isDark ? '#0F766E' : '#8AD3CF'} stopOpacity={isDark ? 0.14 : 0.08} />
              </linearGradient>
              <linearGradient
                id={`band-neg-${gradId}`}
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1={padTop}
                x2="0"
                y2={padTop + plotH}
              >
                <stop offset="0%" stopColor={isDark ? '#F6B95E' : '#D97706'} stopOpacity={isDark ? 0.28 : 0.22} />
                <stop offset="100%" stopColor={isDark ? '#B45309' : '#F6B95E'} stopOpacity={isDark ? 0.1 : 0.06} />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines & Y ticks */}
            {chart.ticks.map((tick) => {
              const y = chart.yAt(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    x2={padLeft + plotW}
                    y1={y}
                    y2={y}
                    stroke={gridColor}
                    strokeWidth={1}
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    fontSize={11.5}
                    fill={axisTextColor}
                    className="tabular-nums"
                  >
                    {formatAxis(tick)}
                  </text>
                </g>
              );
            })}

            {/* Rotated Y-axis label */}
            {yAxisLabel && (
              <text
                x={14}
                y={padTop + plotH / 2}
                textAnchor="middle"
                fontSize={11.5}
                fontWeight={500}
                fill={titleTextColor}
                transform={`rotate(-90, 14, ${padTop + plotH / 2})`}
              >
                {yAxisLabel}
              </text>
            )}

            {/* Shaded band between High (Revenue) and Low (Expenses) */}
            <g>
              {chart.bandSegments.map((seg, i) => (
                <path
                  key={i}
                  d={seg.path}
                  fill={`url(#${seg.isPositive ? `band-pos-${gradId}` : `band-neg-${gradId}`})`}
                />
              ))}
            </g>

            {/* Vertical guide line on active point */}
            {activePoint && (
              <line
                x1={activePoint.highPt.x}
                x2={activePoint.highPt.x}
                y1={padTop}
                y2={padTop + plotH}
                stroke={isDark ? 'rgba(255,255,255,0.2)' : 'rgba(17,30,34,0.16)'}
                strokeWidth={1}
                strokeDasharray="3 4"
              />
            )}

            {/* Lower line (Expenses - Terminal Amber) */}
            <path
              d={chart.lowPath}
              fill="none"
              stroke={lowColor}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Upper line (Revenue - Teal) */}
            <path
              d={chart.highPath}
              fill="none"
              stroke={highColor}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Active hollow dots with colored outer ring */}
            {activePoint && (
              <g>
                <circle
                  cx={activePoint.lowPt.x}
                  cy={activePoint.lowPt.y}
                  r={6.5}
                  fill={isDark ? '#142226' : '#ffffff'}
                  stroke={lowColor}
                  strokeWidth={3}
                />
                <circle
                  cx={activePoint.highPt.x}
                  cy={activePoint.highPt.y}
                  r={6.5}
                  fill={isDark ? '#142226' : '#ffffff'}
                  stroke={highColor}
                  strokeWidth={3}
                />
              </g>
            )}

            {/* X-axis tick labels */}
            {chart.xTickIndices.map((idx) => {
              const x = chart.xAt(idx);
              const isAct = activeIndex === idx;
              const anchor =
                idx === 0
                  ? 'start'
                  : idx === data.length - 1
                    ? 'end'
                    : 'middle';
              return (
                <text
                  key={`${data[idx].label}-${idx}`}
                  x={x}
                  y={size.height - 8}
                  textAnchor={anchor}
                  fontSize={11.5}
                  fontWeight={isAct ? 600 : 400}
                  fill={isAct ? (isDark ? '#ffffff' : '#111e22') : axisTextColor}
                >
                  {data[idx].label}
                </text>
              );
            })}
          </svg>
        )}

        {/* Elevated Floating Tooltip */}
        {activePoint && (
          <div
            style={tooltipStyle}
            className="pointer-events-none absolute z-20 min-w-[178px] rounded-[14px] bg-white dark:bg-[#17252a] border border-black/[0.08] dark:border-white/[0.14] shadow-[0_14px_32px_-8px_rgba(12,28,31,0.28)] px-3.5 py-2.5 text-[12.5px] tabular-nums"
          >
            <div className="font-semibold text-[#111e22] dark:text-white mb-1.5">
              {activePoint.datum.fullLabel || activePoint.datum.label}
            </div>
            <div className="flex items-center justify-between gap-4 py-0.5">
              <span className="inline-flex items-center gap-2 text-[#42585e] dark:text-[#b4c6ca]">
                <span
                  className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                  style={{ backgroundColor: highColor }}
                />
                {highLabel}
              </span>
              <span className="font-semibold text-[#111e22] dark:text-white">
                {formatValue(activePoint.datum.high)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 py-0.5">
              <span className="inline-flex items-center gap-2 text-[#42585e] dark:text-[#b4c6ca]">
                <span
                  className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                  style={{ backgroundColor: lowColor }}
                />
                {lowLabel}
              </span>
              <span className="font-semibold text-[#111e22] dark:text-white">
                {formatValue(activePoint.datum.low)}
              </span>
            </div>
            <div className="mt-1.5 pt-1.5 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-4 text-[11.5px]">
              <span className="text-[#5e7379] dark:text-[#9cb2b7]">Spread</span>
              <span
                className={`font-semibold ${
                  activePoint.datum.high - activePoint.datum.low >= 0
                    ? 'text-[#0F766E] dark:text-[#45D1C2]'
                    : 'text-[#B45309] dark:text-[#F6B95E]'
                }`}
              >
                {activePoint.datum.high - activePoint.datum.low >= 0 ? '+' : '-'}
                {formatValue(Math.abs(activePoint.datum.high - activePoint.datum.low))}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      {footer && (
        <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
          {footer}
        </div>
      )}
    </div>
  );
};

export default RangeBandChart;
