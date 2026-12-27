import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  TrendPeriod,
  TREND_DATASETS,
  buildSmoothLinePath,
  formatCurrency,
  formatCompactINR,
} from '../data/financeData';

interface BalanceTrendCardProps {
  scale: number;
  receivables: number;
  payables: number;
  mrr: number;
  marginPct: number;
  period: TrendPeriod;
  onPeriodChange: (period: TrendPeriod) => void;
}

const PERIODS: TrendPeriod[] = ['6 Months', 'Monthly', 'Quarterly', 'Yearly'];

export const BalanceTrendCard: React.FC<BalanceTrendCardProps> = ({
  scale,
  receivables,
  payables,
  mrr,
  marginPct,
  period,
  onPeriodChange,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(2); // defaults to Sep in 6 Months view
  const dropdownRef = useRef<HTMLDivElement>(null);

  const rawPoints = TREND_DATASETS[period];

  useEffect(() => {
    if (period === '6 Months') setActiveIndex(2);
    else if (period === 'Monthly') setActiveIndex(8);
    else if (period === 'Quarterly') setActiveIndex(2);
    else setActiveIndex(3);
  }, [period]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const scaledPoints = useMemo(() => {
    const visualFactor = scale === 1 ? 1 : Math.max(0.35, Math.min(1.15, 0.6 + scale * 0.4));
    return rawPoints.map((pt) => {
      const val = Math.round(pt.value * visualFactor);
      return { ...pt, value: val, tooltipLabel: formatCompactINR(val) };
    });
  }, [rawPoints, scale]);

  const maxY = useMemo(() => {
    const peak = Math.max(...scaledPoints.map((p) => p.value), 100000);
    return Math.ceil(peak / 500000) * 500000;
  }, [scaledPoints]);

  const yTicks = useMemo(
    () => [1, 0.75, 0.5, 0.25, 0].map((f) => Math.round(maxY * f)),
    [maxY]
  );

  const width = 560;
  const height = 224;
  const padLeft = 62;
  const padRight = 18;
  const padTop = 32;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const coords = useMemo(() => {
    const step = scaledPoints.length > 1 ? plotW / (scaledPoints.length - 1) : plotW;
    return scaledPoints.map((pt, idx) => {
      const clamped = Math.min(maxY, Math.max(0, pt.value));
      return {
        ...pt,
        idx,
        x: padLeft + idx * step,
        y: padTop + plotH - (clamped / maxY) * plotH,
      };
    });
  }, [scaledPoints, plotW, plotH, maxY]);

  const linePath = useMemo(() => buildSmoothLinePath(coords), [coords]);
  const areaPath = useMemo(() => {
    if (coords.length === 0) return '';
    const last = coords[coords.length - 1];
    const first = coords[0];
    return `${linePath} L ${last.x.toFixed(2)} ${(padTop + plotH).toFixed(2)} L ${first.x.toFixed(2)} ${(padTop + plotH).toFixed(2)} Z`;
  }, [coords, linePath, plotH]);

  const safeIdx = Math.min(Math.max(0, activeIndex), coords.length - 1);
  const activePoint = coords[safeIdx];

  const keyFinancials = [
    {
      label: 'Receivables · Payables',
      primary: formatCompactINR(receivables),
      secondary: `Due ${formatCompactINR(payables)}`,
      badge: '4 open',
      positive: true,
    },
    {
      label: 'Monthly recurring (MRR)',
      primary: formatCurrency(mrr, 0),
      secondary: 'vs prev. month',
      badge: '▲ 11.4%',
      positive: true,
    },
    {
      label: 'Growth & profit margin',
      primary: `${marginPct.toFixed(1)}% margin`,
      secondary: 'Net profitability',
      badge: '▲ 18.2%',
      positive: true,
    },
  ];

  return (
    <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col xl:flex-row gap-5 xl:gap-6 h-full">
      {/* Left: Cash flow trend SVG spline chart */}
      <div className="flex flex-col min-w-0 xl:w-[62%]">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white">
            Cash flow trend
          </h2>
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[13px] font-medium text-[#1b2f35] dark:text-[#edf3f4] bg-white/75 dark:bg-white/10 border border-white/90 dark:border-white/12 shadow-[0_2px_10px_-4px_rgba(20,48,54,0.12)] hover:bg-white dark:hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {period}
              <ChevronDown className="w-3.5 h-3.5 text-[#5b7177] dark:text-[#a8bcc0]" />
            </button>
            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-36 rounded-2xl bg-white/95 dark:bg-[#1a292e]/95 backdrop-blur-xl border border-black/5 dark:border-white/10 shadow-xl py-1.5 z-20">
                {PERIODS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      onPeriodChange(p);
                      setDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-1.5 text-[13px] transition-colors cursor-pointer ${
                      p === period
                        ? 'font-semibold text-[#1d6e75] dark:text-[#7ccfd5] bg-[#1d6e75]/8 dark:bg-white/10'
                        : 'text-[#31484e] dark:text-[#cbdadd] hover:bg-black/[0.04] dark:hover:bg-white/5'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Smooth Teal Area Wave matching the attached Cash flow trend chart */}
        <div className="relative flex-1 min-h-[220px] w-full flex items-center">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full"
            role="img"
            aria-label={`Cash flow trend chart showing ${period}`}
          >
            <defs>
              <linearGradient id="rl-cf-stroke" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#1b6e75" />
                <stop offset="50%" stopColor="#268790" />
                <stop offset="100%" stopColor="#3ba3ab" />
              </linearGradient>
              <linearGradient id="rl-cf-fill" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#24848c" stopOpacity="0.42" />
                <stop offset="65%" stopColor="#24848c" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#24848c" stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id="rl-cf-spot" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#58abb1" stopOpacity="0.06" />
                <stop offset="40%" stopColor="#58abb1" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#58abb1" stopOpacity="0.34" />
              </linearGradient>
            </defs>

            {yTicks.map((tick) => {
              const y = padTop + plotH - (tick / maxY) * plotH;
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity="0.08"
                    strokeDasharray="3 4"
                    className="text-[#18333a] dark:text-white"
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10.5"
                    className="fill-[#596f75] dark:fill-[#95acb1] tabular-nums"
                  >
                    {tick === 0 ? '₹0' : formatCompactINR(tick)}
                  </text>
                </g>
              );
            })}

            <path d={areaPath} fill="url(#rl-cf-fill)" />
            <path
              d={linePath}
              fill="none"
              stroke="url(#rl-cf-stroke)"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {activePoint && (
              <g>
                <rect
                  x={activePoint.x - 18}
                  y={Math.max(padTop - 4, activePoint.y - 44)}
                  width={36}
                  height={padTop + plotH - Math.max(padTop - 4, activePoint.y - 44)}
                  rx={16}
                  fill="url(#rl-cf-spot)"
                />
                <g
                  transform={`translate(${Math.min(
                    width - 42,
                    Math.max(padLeft + 36, activePoint.x)
                  )}, ${Math.max(18, Math.min(height - padBottom - 24, activePoint.y - 44))})`}
                >
                  <rect
                    x={-38}
                    y={-14}
                    width={76}
                    height={26}
                    rx={13}
                    className="fill-white dark:fill-[#17252a] stroke-black/[0.08] dark:stroke-white/[0.16]"
                    strokeWidth="1"
                    filter="drop-shadow(0 6px 14px rgba(18, 46, 52, 0.16))"
                  />
                  <text
                    x={0}
                    y={3}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="600"
                    className="fill-[#142226] dark:fill-white tabular-nums"
                  >
                    {activePoint.tooltipLabel}
                  </text>
                </g>
                <circle
                  cx={activePoint.x}
                  cy={activePoint.y}
                  r={7}
                  className="fill-white dark:fill-[#142226]"
                />
                <circle cx={activePoint.x} cy={activePoint.y} r={4.5} fill="#1d6e75" />
              </g>
            )}

            {coords.map((pt) => {
              const isSelected = pt.idx === safeIdx;
              const hitW = coords.length > 1 ? plotW / coords.length : plotW;
              return (
                <g key={pt.label}>
                  <text
                    x={pt.x}
                    y={height - 6}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight={isSelected ? '600' : '400'}
                    className={
                      isSelected
                        ? 'fill-[#122024] dark:fill-white'
                        : 'fill-[#596f75] dark:fill-[#95acb1]'
                    }
                  >
                    {pt.label}
                  </text>
                  <rect
                    x={pt.x - hitW / 2}
                    y={padTop - 16}
                    width={hitW}
                    height={plotH + 38}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setActiveIndex(pt.idx)}
                    onClick={() => setActiveIndex(pt.idx)}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Right: Key Business Health Panel (Receivables/Payables, MRR, Growth & Margin) */}
      <div className="xl:w-[38%] xl:pl-5 xl:border-l border-black/[0.06] dark:border-white/[0.08] flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white">
            Cash Flow Health
          </h2>
        </div>

        <div className="flex flex-col gap-3 flex-1 justify-between">
          {keyFinancials.map((item) => (
            <div
              key={item.label}
              className="glass-inner rounded-[16px] px-4 py-3.5 flex items-center justify-between gap-3 transition-transform duration-150 hover:translate-y-[-1px]"
            >
              <div className="min-w-0">
                <div className="text-[16.5px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white tabular-nums leading-tight truncate">
                  {item.primary}
                </div>
                <div className="text-[12px] font-medium text-[#64787e] dark:text-[#9cb2b7] mt-1 truncate">
                  {item.label}
                </div>
              </div>
              <div className="flex flex-col items-end shrink-0">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums whitespace-nowrap bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F766E]/25 dark:text-[#45D1C2]">
                  {item.badge}
                </span>
                <span className="text-[11px] text-[#6d8086] dark:text-[#95acb1] mt-1 whitespace-nowrap tabular-nums">
                  {item.secondary}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
