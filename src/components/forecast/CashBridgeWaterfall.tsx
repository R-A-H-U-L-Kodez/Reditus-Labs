import React, { useMemo, useState } from 'react';
import { formatCompactINR, formatCurrency } from '../../data/financeData';

interface CashBridgeWaterfallProps {
  startingBalance: number;
  openReceivables: number;
  retainers90d: number;
  readyMilestones: number;
  weightedPipeline90d: number;
  infraOut90d: number;
  recurringExp90d: number;
  scheduledOut: number;
  companyRetainedPct: number;
}

interface WaterfallStep {
  id: string;
  label: string;
  shortLabel: string;
  delta: number;
  startYVal: number;
  endYVal: number;
  kind: 'total' | 'in' | 'out';
  note: string;
}

export const CashBridgeWaterfall: React.FC<CashBridgeWaterfallProps> = ({
  startingBalance,
  openReceivables,
  retainers90d,
  readyMilestones,
  weightedPipeline90d,
  infraOut90d,
  recurringExp90d,
  scheduledOut,
  companyRetainedPct,
}) => {
  const [includeRetainedDraw, setIncludeRetainedDraw] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const bridge = useMemo(() => {
    const netSurplus =
      openReceivables +
      retainers90d +
      readyMilestones +
      weightedPipeline90d -
      (infraOut90d + recurringExp90d + scheduledOut);

    const founderPoolPct = Math.max(0, 100 - companyRetainedPct);
    const estFounderDist =
      includeRetainedDraw && netSurplus > 0
        ? Math.round((netSurplus * founderPoolPct) / 100)
        : 0;

    const rawSteps: {
      id: string;
      label: string;
      shortLabel: string;
      delta: number;
      kind: 'total' | 'in' | 'out';
      note: string;
    }[] = [
      {
        id: 'start',
        label: 'Cash on hand',
        shortLabel: 'Today',
        delta: startingBalance,
        kind: 'total',
        note: 'Current live bank balance',
      },
      {
        id: 'ar',
        label: 'Open invoices',
        shortLabel: 'Invoices',
        delta: openReceivables,
        kind: 'in',
        note: 'Sent, partial & overdue balances',
      },
      {
        id: 'ret',
        label: 'Active retainers (90d)',
        shortLabel: 'Retainers',
        delta: retainers90d,
        kind: 'in',
        note: 'Three months of recurring retainers',
      },
      {
        id: 'ms',
        label: 'Unbilled milestones',
        shortLabel: 'Milestones',
        delta: readyMilestones,
        kind: 'in',
        note: 'Completed or near-term deliverables',
      },
      {
        id: 'pipe',
        label: 'Weighted pipeline',
        shortLabel: 'Pipeline',
        delta: weightedPipeline90d,
        kind: 'in',
        note: 'Risk-adjusted deals closing in 90d',
      },
      {
        id: 'out',
        label: 'Infra & AI stack (90d)',
        shortLabel: 'Infra/AI',
        delta: -infraOut90d,
        kind: 'out',
        note: 'Cloud, LLM APIs & SaaS tools',
      },
      {
        id: 'opex',
        label: 'OpEx & payouts',
        shortLabel: 'OpEx',
        delta: -(recurringExp90d + scheduledOut),
        kind: 'out',
        note: 'Recurring expenses & scheduled outflows',
      },
    ];

    if (includeRetainedDraw && estFounderDist > 0) {
      rawSteps.push({
        id: 'draws',
        label: `Founder pool (${founderPoolPct}%)`,
        shortLabel: 'Draws',
        delta: -estFounderDist,
        kind: 'out',
        note: `After keeping ${companyRetainedPct}% in company reserve`,
      });
    }

    let running = 0;
    const computed: WaterfallStep[] = rawSteps.map((st, idx) => {
      if (idx === 0) {
        running = st.delta;
        return { ...st, startYVal: 0, endYVal: running };
      }
      const startYVal = running;
      running = Math.max(0, running + st.delta);
      return { ...st, startYVal, endYVal: running };
    });

    computed.push({
      id: 'end',
      label: 'Projected Day 90',
      shortLabel: 'Day 90',
      delta: running,
      startYVal: 0,
      endYVal: running,
      kind: 'total',
      note: includeRetainedDraw
        ? 'After estimated founder profit distribution'
        : 'Before founder profit distributions',
    });

    return { steps: computed, ending: running, netChange: running - startingBalance };
  }, [
    companyRetainedPct,
    includeRetainedDraw,
    infraOut90d,
    openReceivables,
    readyMilestones,
    recurringExp90d,
    retainers90d,
    scheduledOut,
    startingBalance,
    weightedPipeline90d,
  ]);

  const activeStep = bridge.steps.find((s) => s.id === hoveredId) ?? bridge.steps[bridge.steps.length - 1];

  const W = 680;
  const H = 256;
  const padL = 64;
  const padR = 24;
  const padT = 28;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxVal = Math.max(...bridge.steps.flatMap((s) => [s.startYVal, s.endYVal]), 1) * 1.1;
  const yAt = (v: number) => padT + plotH - (v / maxVal) * plotH;

  const count = bridge.steps.length;
  const slotW = plotW / count;
  const barW = Math.min(44, slotW * 0.62);

  return (
    <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white">
            90-day cash bridge
          </h2>
          <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5">
            Step-by-step waterfall from live bank balance to Day 90 cash
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIncludeRetainedDraw((v) => !v)}
          className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            includeRetainedDraw
              ? 'bg-[#0F766E] text-white'
              : 'bg-black/[0.04] dark:bg-white/[0.07] text-[#42585e] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
          }`}
        >
          {includeRetainedDraw ? 'With founder draws' : 'Include founder draws'}
        </button>
      </div>

      {/* Focused Step Readout */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-black/[0.05] dark:border-white/[0.07] text-[12.5px] tabular-nums">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-[#111e22] dark:text-white truncate">
            {activeStep.label}
          </span>
          <span className="text-[#5e7379] dark:text-[#9cb2b7] hidden sm:inline truncate">
            · {activeStep.note}
          </span>
        </div>
        <span
          className={`font-semibold shrink-0 ${
            activeStep.kind === 'out'
              ? 'text-[#B45309] dark:text-[#F6B95E]'
              : activeStep.kind === 'in'
                ? 'text-[#0F766E] dark:text-[#45D1C2]'
                : 'text-[#111e22] dark:text-white'
          }`}
        >
          {activeStep.kind === 'in' ? '+ ' : activeStep.kind === 'out' ? '− ' : ''}
          {formatCurrency(Math.abs(activeStep.delta), 0)}
        </span>
      </div>

      {/* Floating Waterfall SVG */}
      <div className="w-full overflow-x-auto reditus-scroll">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full min-w-[460px] h-[250px]"
          role="img"
          aria-label="90-day cash bridge waterfall chart"
          onMouseLeave={() => setHoveredId(null)}
        >
          {[0, 0.5, 1].map((t) => {
            const v = maxVal * t;
            const y = yAt(v);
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
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  className="fill-[#6d8288] dark:fill-[#8ea5aa] tabular-nums"
                >
                  {formatCompactINR(v)}
                </text>
              </g>
            );
          })}

          {bridge.steps.map((st, idx) => {
            const cx = padL + idx * slotW + slotW / 2;
            const x = cx - barW / 2;
            const yTop = yAt(Math.max(st.startYVal, st.endYVal));
            const yBot = yAt(Math.min(st.startYVal, st.endYVal));
            const rectH = Math.max(4, yBot - yTop);
            const isHovered = hoveredId === st.id;
            const next = bridge.steps[idx + 1];

            const fill =
              st.kind === 'total'
                ? '#112a31'
                : st.kind === 'in'
                  ? '#0F766E'
                  : '#D97706';

            const darkFill =
              st.kind === 'total'
                ? 'dark:fill-[#45D1C2]'
                : st.kind === 'in'
                  ? 'dark:fill-[#2A9D8F]'
                  : 'dark:fill-[#F6B95E]';

            return (
              <g
                key={st.id}
                onMouseEnter={() => setHoveredId(st.id)}
                className="cursor-pointer"
              >
                {/* Connector Hairline to Next Bar */}
                {next && (
                  <line
                    x1={x + barW}
                    y1={yAt(st.endYVal)}
                    x2={padL + (idx + 1) * slotW + slotW / 2 - barW / 2}
                    y2={yAt(st.endYVal)}
                    stroke="currentColor"
                    strokeOpacity="0.22"
                    strokeDasharray="3 3"
                  />
                )}

                <rect
                  x={x}
                  y={yTop}
                  width={barW}
                  height={rectH}
                  rx="6"
                  fill={fill}
                  opacity={hoveredId && !isHovered ? 0.45 : 1}
                  className={`transition-opacity duration-150 ${darkFill}`}
                />

                {/* Top Value Label */}
                <text
                  x={cx}
                  y={Math.max(14, yTop - 6)}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="600"
                  className={`tabular-nums ${
                    st.kind === 'out'
                      ? 'fill-[#B45309] dark:fill-[#F6B95E]'
                      : st.kind === 'in'
                        ? 'fill-[#0F766E] dark:fill-[#45D1C2]'
                        : 'fill-[#111e22] dark:fill-white'
                  }`}
                >
                  {st.kind === 'in' ? '+' : st.kind === 'out' ? '−' : ''}
                  {formatCompactINR(Math.abs(st.delta))}
                </text>

                {/* X-Axis Category Label */}
                <text
                  x={cx}
                  y={H - 12}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight={isHovered ? 700 : 500}
                  className="fill-[#52686e] dark:fill-[#a8bcc0]"
                >
                  {st.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="pt-2 border-t border-black/[0.05] dark:border-white/[0.07] flex items-center justify-between text-[12px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
        <span>90-day net delta</span>
        <span
          className={`font-semibold ${
            bridge.netChange >= 0
              ? 'text-[#0F766E] dark:text-[#45D1C2]'
              : 'text-[#B45309] dark:text-[#F6B95E]'
          }`}
        >
          {bridge.netChange >= 0 ? '+ ' : '− '}
          {formatCurrency(Math.abs(bridge.netChange), 0)}
        </span>
      </div>
    </section>
  );
};
