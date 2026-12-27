import React, { useMemo, useState } from 'react';
import { RotateCcw, SlidersHorizontal, TrendingUp } from 'lucide-react';
import { formatCompactINR, formatCurrency } from '../../data/financeData';

export type ScenarioPreset = 'conservative' | 'base' | 'optimistic';

interface ScenarioFanChartProps {
  startingBalance: number;
  openReceivables: number;
  monthlyRetainers: number;
  weightedPipelineMonthly: number;
  monthlyBurn: number;
  reserveMonths: number;
}

interface MonthPoint {
  monthIndex: number;
  label: string;
  conservative: number;
  base: number;
  optimistic: number;
  reserveFloor: number;
}

const PRESET_PARAMS: Record<
  ScenarioPreset,
  { collectionRate: number; pipelineBoost: number; burnDeltaPct: number; extraMonthlyCost: number }
> = {
  conservative: { collectionRate: 65, pipelineBoost: 45, burnDeltaPct: 12, extraMonthlyCost: 0 },
  base: { collectionRate: 85, pipelineBoost: 100, burnDeltaPct: 0, extraMonthlyCost: 0 },
  optimistic: { collectionRate: 98, pipelineBoost: 145, burnDeltaPct: -5, extraMonthlyCost: 0 },
};

const MONTH_NAMES = ['Today', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

export const ScenarioFanChart: React.FC<ScenarioFanChartProps> = ({
  startingBalance,
  openReceivables,
  monthlyRetainers,
  weightedPipelineMonthly,
  monthlyBurn,
  reserveMonths,
}) => {
  const [preset, setPreset] = useState<ScenarioPreset>('base');
  const [controlsOpen, setControlsOpen] = useState(true);
  const [collectionRate, setCollectionRate] = useState(85);
  const [pipelineBoost, setPipelineBoost] = useState(100);
  const [burnDeltaPct, setBurnDeltaPct] = useState(0);
  const [extraMonthlyCost, setExtraMonthlyCost] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const applyPreset = (next: ScenarioPreset) => {
    setPreset(next);
    const p = PRESET_PARAMS[next];
    setCollectionRate(p.collectionRate);
    setPipelineBoost(p.pipelineBoost);
    setBurnDeltaPct(p.burnDeltaPct);
    setExtraMonthlyCost(p.extraMonthlyCost);
  };

  const handleReset = () => applyPreset('base');

  const model = useMemo(() => {
    const adjustedBurn = Math.max(
      50000,
      Math.round(monthlyBurn * (1 + burnDeltaPct / 100) + extraMonthlyCost)
    );
    const reserveFloor = Math.round(adjustedBurn * Math.max(1, reserveMonths));

    const points: MonthPoint[] = [];
    let cBal = startingBalance;
    let bBal = startingBalance;
    let oBal = startingBalance;

    points.push({
      monthIndex: 0,
      label: MONTH_NAMES[0],
      conservative: cBal,
      base: bBal,
      optimistic: oBal,
      reserveFloor,
    });

    for (let m = 1; m <= 6; m++) {
      // Receivables primarily settle across months 1–2
      const recShare = m === 1 ? 0.72 : m === 2 ? 0.28 : 0;
      const recCash = openReceivables * recShare;

      // Pipeline ramps steadily over quarters
      const pipeRamp = m === 1 ? 0.45 : m === 2 ? 0.75 : 1;

      const baseIn =
        recCash * (collectionRate / 100) +
        monthlyRetainers +
        weightedPipelineMonthly * (pipelineBoost / 100) * pipeRamp;

      const consIn =
        recCash * Math.max(0.35, (collectionRate - 22) / 100) +
        monthlyRetainers * 0.88 +
        weightedPipelineMonthly * Math.max(0.2, (pipelineBoost - 50) / 100) * pipeRamp;

      const optIn =
        recCash * Math.min(1, (collectionRate + 10) / 100) +
        monthlyRetainers * 1.12 +
        weightedPipelineMonthly * ((pipelineBoost + 40) / 100) * pipeRamp;

      cBal = Math.max(0, Math.round(cBal + consIn - adjustedBurn * 1.1));
      bBal = Math.max(0, Math.round(bBal + baseIn - adjustedBurn));
      oBal = Math.max(0, Math.round(oBal + optIn - adjustedBurn * 0.94));

      points.push({
        monthIndex: m,
        label: `${MONTH_NAMES[m]} '27`,
        conservative: cBal,
        base: bBal,
        optimistic: oBal,
        reserveFloor,
      });
    }

    const end = points[points.length - 1];
    const spread = end.optimistic - end.conservative;
    const netBaseChange = end.base - startingBalance;
    const baseRunway = adjustedBurn > 0 ? end.base / adjustedBurn : 99;
    const minConservative = Math.min(...points.map((p) => p.conservative));
    const breachesFloor = minConservative < reserveFloor;

    return {
      points,
      adjustedBurn,
      reserveFloor,
      end,
      spread,
      netBaseChange,
      baseRunway,
      breachesFloor,
    };
  }, [
    burnDeltaPct,
    collectionRate,
    extraMonthlyCost,
    monthlyBurn,
    monthlyRetainers,
    openReceivables,
    pipelineBoost,
    reserveMonths,
    startingBalance,
    weightedPipelineMonthly,
  ]);

  // SVG chart geometry
  const W = 820;
  const H = 268;
  const padL = 68;
  const padR = 26;
  const padT = 26;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const allVals = [
    ...model.points.flatMap((p) => [p.conservative, p.base, p.optimistic]),
    model.reserveFloor,
  ];
  const minV = Math.max(0, Math.min(...allVals) * 0.86);
  const maxV = Math.max(...allVals, 1) * 1.08;
  const spanV = Math.max(1, maxV - minV);

  const xAt = (idx: number) => padL + (idx / (model.points.length - 1)) * plotW;
  const yAt = (val: number) => padT + plotH - ((val - minV) / spanV) * plotH;

  const buildLine = (key: 'conservative' | 'base' | 'optimistic') =>
    model.points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(p[key]).toFixed(1)}`)
      .join(' ');

  const buildSmoothBand = (
    upper: 'optimistic' | 'base',
    lower: 'base' | 'conservative'
  ) => {
    const top = model.points.map(
      (p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(p[upper]).toFixed(1)}`
    );
    const bot = [...model.points]
      .reverse()
      .map(
        (p, i) =>
          `L ${xAt(model.points.length - 1 - i).toFixed(1)} ${yAt(p[lower]).toFixed(1)}`
      );
    return `${top.join(' ')} ${bot.join(' ')} Z`;
  };

  const reserveY = yAt(model.reserveFloor);
  const activeIdx = hoveredIdx ?? model.points.length - 1;
  const activePt = model.points[activeIdx];
  const activeX = xAt(activeIdx);

  return (
    <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col gap-5">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[#5e7379] dark:text-[#9cb2b7]">
            <TrendingUp className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#45D1C2]" />
            <span>180-day probabilistic cash fan</span>
            <span aria-hidden="true">·</span>
            <span>Interactive stress test</span>
          </div>
          <div className="flex items-baseline gap-3 flex-wrap mt-1">
            <h2 className="text-[28px] lg:text-[32px] font-semibold tracking-[-0.03em] text-[#111e22] dark:text-white tabular-nums leading-none">
              {formatCompactINR(model.end.base)}
            </h2>
            <span className="text-[13px] font-semibold text-[#0F766E] dark:text-[#45D1C2] tabular-nums">
              {model.netBaseChange >= 0 ? '+' : '−'}
              {formatCompactINR(Math.abs(model.netBaseChange))} vs today
            </span>
            <span className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
              · {model.baseRunway.toFixed(1)} mo projected runway
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center p-1 rounded-full bg-black/[0.04] dark:bg-white/[0.06]">
            {(
              [
                { id: 'conservative', label: 'Conservative' },
                { id: 'base', label: 'Base Case' },
                { id: 'optimistic', label: 'Optimistic' },
              ] as { id: ScenarioPreset; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => applyPreset(opt.id)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  preset === opt.id
                    ? 'bg-[#0F766E] text-white shadow-sm'
                    : 'text-[#42585e] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setControlsOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12px] font-medium bg-black/[0.04] dark:bg-white/[0.06] text-[#42585e] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {controlsOpen ? 'Hide levers' : 'Tune levers'}
          </button>
        </div>
      </div>

      {/* Inline Legend & Live Hover Readout */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-black/[0.05] dark:border-white/[0.07] text-[12px] tabular-nums">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="inline-flex items-center gap-1.5 text-[#42585e] dark:text-[#b4c6ca]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#45D1C2]" />
            Upside: <strong className="text-[#111e22] dark:text-white">{formatCompactINR(activePt.optimistic)}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#42585e] dark:text-[#b4c6ca]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0F766E]" />
            Base: <strong className="text-[#111e22] dark:text-white">{formatCompactINR(activePt.base)}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#42585e] dark:text-[#b4c6ca]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
            Downside: <strong className="text-[#111e22] dark:text-white">{formatCompactINR(activePt.conservative)}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#5e7379] dark:text-[#9cb2b7]">
            <span className="w-3 border-t-2 border-dashed border-[#B45309]/70" />
            {reserveMonths}mo floor: {formatCompactINR(model.reserveFloor)}
          </span>
        </div>
        <span className="text-[#5e7379] dark:text-[#9cb2b7]">
          {activePt.label} spread:{' '}
          <strong className="text-[#111e22] dark:text-white">
            {formatCompactINR(activePt.optimistic - activePt.conservative)}
          </strong>
          {model.breachesFloor && (
            <span className="ml-2 text-[#B45309] dark:text-[#F6B95E] font-semibold">
              · Downside dips below reserve
            </span>
          )}
        </span>
      </div>

      {/* Multi-band Fan SVG */}
      <div className="w-full overflow-x-auto reditus-scroll">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full min-w-[540px] h-[268px]"
          role="img"
          aria-label="Six month probabilistic cash flow fan chart"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="fanUpperGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#2A9D8F" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#45D1C2" stopOpacity="0.30" />
            </linearGradient>
            <linearGradient id="fanLowerGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0F766E" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#D97706" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const val = minV + t * spanV;
            const y = yAt(val);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity="0.07"
                />
                <text
                  x={padL - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10.5"
                  className="fill-[#6d8288] dark:fill-[#8ea5aa] tabular-nums"
                >
                  {formatCompactINR(val)}
                </text>
              </g>
            );
          })}

          {/* Confidence Cone Fills */}
          <path d={buildSmoothBand('optimistic', 'base')} fill="url(#fanUpperGrad)" />
          <path d={buildSmoothBand('base', 'conservative')} fill="url(#fanLowerGrad)" />

          {/* Reserve Buffer Safety Line */}
          {reserveY >= padT && reserveY <= padT + plotH && (
            <g>
              <line
                x1={padL}
                y1={reserveY}
                x2={W - padR}
                y2={reserveY}
                stroke="#B45309"
                strokeOpacity="0.6"
                strokeWidth="1.4"
                strokeDasharray="5 5"
              />
              <text
                x={W - padR}
                y={Math.max(padT + 10, reserveY - 6)}
                textAnchor="end"
                fontSize="10"
                fontWeight="600"
                className="fill-[#B45309] dark:fill-[#F6B95E] stroke-white/85 dark:stroke-[#142025]/85"
                strokeWidth="3.5"
                paintOrder="stroke"
              >
                Operating reserve floor
              </text>
            </g>
          )}

          {/* Scenario Curves */}
          <path
            d={buildLine('optimistic')}
            fill="none"
            stroke="#2A9D8F"
            strokeWidth="1.8"
            strokeOpacity="0.85"
            strokeDasharray="4 3"
          />
          <path
            d={buildLine('conservative')}
            fill="none"
            stroke="#D97706"
            strokeWidth="1.8"
            strokeOpacity="0.9"
            strokeDasharray="4 3"
          />
          <path
            d={buildLine('base')}
            fill="none"
            stroke="#0F766E"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Active Vertical Cursor Hairline */}
          <line
            x1={activeX}
            y1={padT}
            x2={activeX}
            y2={padT + plotH}
            stroke="#0F766E"
            strokeOpacity="0.28"
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Active Dots */}
          <circle cx={activeX} cy={yAt(activePt.optimistic)} r="4" fill="#2A9D8F" stroke="#fff" strokeWidth="1.5" />
          <circle cx={activeX} cy={yAt(activePt.base)} r="5.5" fill="#0F766E" stroke="#fff" strokeWidth="2" />
          <circle cx={activeX} cy={yAt(activePt.conservative)} r="4" fill="#D97706" stroke="#fff" strokeWidth="1.5" />

          {/* Interactive Hit Zones & X Labels */}
          {model.points.map((p, idx) => {
            const cx = xAt(idx);
            const sliceW = plotW / (model.points.length - 1);
            return (
              <g key={p.label}>
                <text
                  x={cx}
                  y={H - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={idx === activeIdx ? 700 : 500}
                  className={
                    idx === activeIdx
                      ? 'fill-[#0F766E] dark:fill-[#45D1C2]'
                      : 'fill-[#5e7379] dark:fill-[#9cb2b7]'
                  }
                >
                  {p.label}
                </text>
                <rect
                  x={cx - sliceW / 2}
                  y={padT}
                  width={sliceW}
                  height={plotH + 22}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive What-If Levers Rail */}
      {controlsOpen && (
        <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-[#42585e] dark:text-[#b4c6ca]">
                Receivable collection
              </span>
              <span className="font-semibold text-[#0F766E] dark:text-[#45D1C2] tabular-nums">
                {collectionRate}%
              </span>
            </div>
            <input
              type="range"
              min={40}
              max={100}
              step={1}
              value={collectionRate}
              onChange={(e) => setCollectionRate(Number(e.target.value))}
              className="accent-[#0F766E] cursor-pointer h-1.5"
            />
            <span className="text-[11px] text-[#6d8288] dark:text-[#8ea5aa] tabular-nums">
              {formatCurrency(Math.round((openReceivables * collectionRate) / 100), 0)} expected
            </span>
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-[#42585e] dark:text-[#b4c6ca]">
                Pipeline conversion
              </span>
              <span className="font-semibold text-[#0F766E] dark:text-[#45D1C2] tabular-nums">
                {pipelineBoost}%
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={180}
              step={5}
              value={pipelineBoost}
              onChange={(e) => setPipelineBoost(Number(e.target.value))}
              className="accent-[#0F766E] cursor-pointer h-1.5"
            />
            <span className="text-[11px] text-[#6d8288] dark:text-[#8ea5aa] tabular-nums">
              {formatCompactINR(Math.round((weightedPipelineMonthly * pipelineBoost) / 100))}/mo weighted
            </span>
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-[#42585e] dark:text-[#b4c6ca]">
                Operating burn swing
              </span>
              <span
                className={`font-semibold tabular-nums ${
                  burnDeltaPct > 0
                    ? 'text-[#B45309] dark:text-[#F6B95E]'
                    : 'text-[#0F766E] dark:text-[#45D1C2]'
                }`}
              >
                {burnDeltaPct > 0 ? '+' : ''}
                {burnDeltaPct}%
              </span>
            </div>
            <input
              type="range"
              min={-25}
              max={40}
              step={1}
              value={burnDeltaPct}
              onChange={(e) => setBurnDeltaPct(Number(e.target.value))}
              className="accent-[#D97706] cursor-pointer h-1.5"
            />
            <span className="text-[11px] text-[#6d8288] dark:text-[#8ea5aa] tabular-nums">
              {formatCompactINR(model.adjustedBurn)}/mo effective burn
            </span>
          </label>

          <div className="flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-[#42585e] dark:text-[#b4c6ca]">
                Planned hire / tool
              </span>
              <span className="font-semibold text-[#B45309] dark:text-[#F6B95E] tabular-nums">
                {extraMonthlyCost === 0 ? 'None' : `+${formatCompactINR(extraMonthlyCost)}/mo`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={300000}
              step={25000}
              value={extraMonthlyCost}
              onChange={(e) => setExtraMonthlyCost(Number(e.target.value))}
              className="accent-[#D97706] cursor-pointer h-1.5"
            />
            <div className="flex items-center justify-between text-[11px] text-[#6d8288] dark:text-[#8ea5aa]">
              <span>Add hypothetical cost</span>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 font-semibold text-[#0F766E] dark:text-[#45D1C2] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
