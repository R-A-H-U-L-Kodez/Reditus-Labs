import React, { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { formatCompactINR, formatCurrency } from '../../data/financeData';

export interface ScheduledCashEvent {
  id: string;
  date: string;
  title: string;
  category: string;
  amount: number;
  isInflow: boolean;
}

interface LiquidityCalendarCardProps {
  events: ScheduledCashEvent[];
  baseDateIso?: string;
}

interface WeekBucket {
  weekIndex: number;
  label: string;
  rangeLabel: string;
  startMs: number;
  endMs: number;
  inflows: number;
  outflows: number;
  net: number;
  events: ScheduledCashEvent[];
}

function fmtShortDate(ms: number): string {
  return new Date(ms).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

export const LiquidityCalendarCard: React.FC<LiquidityCalendarCardProps> = ({
  events,
  baseDateIso = '2026-12-27',
}) => {
  const weeks = useMemo<WeekBucket[]>(() => {
    const startBase = Date.parse(`${baseDateIso}T00:00:00Z`);
    const weekMs = 7 * 86400000;
    const buckets: WeekBucket[] = Array.from({ length: 13 }, (_, idx) => {
      const startMs = startBase + idx * weekMs;
      const endMs = startMs + weekMs - 1;
      return {
        weekIndex: idx,
        label: `W${idx + 1}`,
        rangeLabel: `${fmtShortDate(startMs)} – ${fmtShortDate(endMs)}`,
        startMs,
        endMs,
        inflows: 0,
        outflows: 0,
        net: 0,
        events: [],
      };
    });

    for (const ev of events) {
      const evMs = Date.parse(`${ev.date}T00:00:00Z`);
      if (Number.isNaN(evMs)) continue;
      // Place overdue events before baseDateIso into Week 1
      let idx = 0;
      if (evMs >= startBase) {
        idx = Math.floor((evMs - startBase) / weekMs);
      }
      if (idx >= 0 && idx < 13) {
        const b = buckets[idx];
        b.events.push(ev);
        if (ev.isInflow) b.inflows += ev.amount;
        else b.outflows += ev.amount;
        b.net = b.inflows - b.outflows;
      }
    }

    return buckets;
  }, [baseDateIso, events]);

  const initialWeekIdx = useMemo(() => {
    const busiest = weeks.reduce(
      (best, w) => (Math.abs(w.net) > Math.abs(best.net) ? w : best),
      weeks[0]
    );
    return busiest?.weekIndex ?? 0;
  }, [weeks]);

  const [selectedIdx, setSelectedIdx] = useState<number>(initialWeekIdx);

  const maxAbsNet = Math.max(...weeks.map((w) => Math.abs(w.net)), 1);
  const selected = weeks[selectedIdx] ?? weeks[0];
  const deficitWeeks = weeks.filter((w) => w.net < 0).length;
  const inflowWeeks = weeks.filter((w) => w.net > 0).length;

  const cellStyle = (
    net: number
  ): { bg: string; textClass: string } => {
    if (net === 0) {
      return {
        bg: 'rgba(120, 144, 150, 0.14)',
        textClass: 'text-[#52686e] dark:text-[#b4c6ca]',
      };
    }
    const intensity = Math.max(0.18, Math.min(0.95, Math.abs(net) / maxAbsNet));
    if (net > 0) {
      return {
        bg: `rgba(15, 118, 110, ${intensity.toFixed(2)})`,
        textClass: intensity > 0.45 ? 'text-white' : 'text-[#0F766E] dark:text-[#7de6db]',
      };
    }
    return {
      bg: `rgba(217, 119, 6, ${intensity.toFixed(2)})`,
      textClass: intensity > 0.45 ? 'text-white' : 'text-[#B45309] dark:text-[#FCD18E]',
    };
  };

  return (
    <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#0F766E] dark:text-[#45D1C2]" />
            13-week liquidity rhythm
          </h2>
          <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5 tabular-nums">
            {inflowWeeks} net-positive · {deficitWeeks} net-outflow weeks over next 90 days
          </p>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-[#5e7379] dark:text-[#9cb2b7] shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#0F766E]" />
            Inflow
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#D97706]" />
            Outflow
          </span>
        </div>
      </div>

      {/* 13-Week Heatmap Strip */}
      <div className="grid grid-cols-4 sm:grid-cols-7 2xl:grid-cols-13 gap-1.5">
        {weeks.map((w) => {
          const isSelected = w.weekIndex === selectedIdx;
          const style = cellStyle(w.net);
          return (
            <button
              key={w.label}
              type="button"
              onClick={() => setSelectedIdx(w.weekIndex)}
              title={`${w.label} (${w.rangeLabel}): ${w.net >= 0 ? '+' : '−'}${formatCompactINR(Math.abs(w.net))}`}
              className={`group flex flex-col items-center justify-between rounded-[12px] py-2.5 px-1 min-h-[68px] transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${style.textClass} ${
                isSelected ? 'ring-2 ring-[#111e22] dark:ring-white -translate-y-0.5' : 'hover:-translate-y-0.5'
              }`}
              style={{ backgroundColor: style.bg }}
            >
              <span className="text-[10.5px] font-semibold leading-none">
                {w.label}
              </span>
              <span className="text-[10px] font-semibold tabular-nums leading-none mt-2 whitespace-nowrap">
                {w.net === 0 ? '—' : `${w.net > 0 ? '+' : '−'}${formatCompactINR(Math.abs(w.net)).replace('₹', '')}`}
              </span>
              <span className="text-[9.5px] opacity-85 leading-none mt-1 tabular-nums whitespace-nowrap">
                {w.events.length} {w.events.length === 1 ? 'evt' : 'evts'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Week Event Ledger */}
      <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="text-[13px] font-semibold text-[#111e22] dark:text-white tabular-nums">
            Week {selected.weekIndex + 1} · {selected.rangeLabel}
          </div>
          <div className="flex items-center gap-3 text-[12px] tabular-nums">
            <span className="text-[#0F766E] dark:text-[#45D1C2] font-semibold">
              In {formatCompactINR(selected.inflows)}
            </span>
            <span className="text-[#B45309] dark:text-[#F6B95E] font-semibold">
              Out {formatCompactINR(selected.outflows)}
            </span>
            <span className="text-[#111e22] dark:text-white font-semibold">
              Net {selected.net >= 0 ? '+' : '−'}
              {formatCompactINR(Math.abs(selected.net))}
            </span>
          </div>
        </div>

        {selected.events.length === 0 ? (
          <p className="py-4 text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7] text-center">
            No scheduled cash movements in this week.
          </p>
        ) : (
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06] max-h-[156px] overflow-y-auto reditus-scroll pr-1">
            {selected.events.map((ev) => (
              <div key={ev.id} className="py-2 flex items-center justify-between gap-3 text-[12.5px]">
                <div className="min-w-0">
                  <div className="font-medium text-[#111e22] dark:text-white truncate">
                    {ev.title}
                  </div>
                  <div className="text-[11px] text-[#6d8288] dark:text-[#8ea5aa] tabular-nums">
                    {ev.category} · {ev.date}
                  </div>
                </div>
                <span
                  className={`font-semibold tabular-nums shrink-0 ${
                    ev.isInflow
                      ? 'text-[#0F766E] dark:text-[#45D1C2]'
                      : 'text-[#B45309] dark:text-[#F6B95E]'
                  }`}
                >
                  {ev.isInflow ? '+ ' : '− '}
                  {formatCurrency(ev.amount, 0)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
