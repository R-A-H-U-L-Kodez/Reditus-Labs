import React, { useEffect, useMemo, useState } from 'react';
import { formatCompactINR, formatCurrency } from '../../data/financeData';

export interface CertaintyTier {
  id: 'contracted' | 'committed' | 'probable' | 'speculative';
  label: string;
  weightPct: number;
  amount: number;
  weightedAmount: number;
  itemsCount: number;
  summary: string;
  color: string;
  darkColor: string;
}

interface RevenueCertaintyCardProps {
  contractedAmount: number;
  contractedCount: number;
  committedAmount: number;
  committedCount: number;
  probableAmount: number;
  probableCount: number;
  speculativeAmount: number;
  speculativeCount: number;
}

export const RevenueCertaintyCard: React.FC<RevenueCertaintyCardProps> = ({
  contractedAmount,
  contractedCount,
  committedAmount,
  committedCount,
  probableAmount,
  probableCount,
  speculativeAmount,
  speculativeCount,
}) => {
  const [activeId, setActiveId] = useState<CertaintyTier['id'] | null>(null);
  const [isDark, setIsDark] = useState<boolean>(
    () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setIsDark(root.classList.contains('dark'));
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  const tiers = useMemo<CertaintyTier[]>(() => {
    const raw = [
      {
        id: 'contracted' as const,
        label: 'Contracted',
        weightPct: 100,
        amount: contractedAmount,
        itemsCount: contractedCount,
        summary: 'Active retainers & due invoices',
        color: '#0F766E',
        darkColor: '#45D1C2',
      },
      {
        id: 'committed' as const,
        label: 'Committed',
        weightPct: 80,
        amount: committedAmount,
        itemsCount: committedCount,
        summary: 'Ready milestones & Negotiation deals',
        color: '#2A9D8F',
        darkColor: '#2A9D8F',
      },
      {
        id: 'probable' as const,
        label: 'Probable',
        weightPct: 50,
        amount: probableAmount,
        itemsCount: probableCount,
        summary: 'Proposal & Qualified pipeline',
        color: '#D97706',
        darkColor: '#F6B95E',
      },
      {
        id: 'speculative' as const,
        label: 'Speculative',
        weightPct: 20,
        amount: speculativeAmount,
        itemsCount: speculativeCount,
        summary: 'Early leads & future milestones',
        color: '#B45309',
        darkColor: '#D97706',
      },
    ];
    return raw.map((t) => ({
      ...t,
      weightedAmount: Math.round((t.amount * t.weightPct) / 100),
    }));
  }, [
    committedAmount,
    committedCount,
    contractedAmount,
    contractedCount,
    probableAmount,
    probableCount,
    speculativeAmount,
    speculativeCount,
  ]);

  const totalRaw = tiers.reduce((s, t) => s + t.amount, 0);
  const totalWeighted = tiers.reduce((s, t) => s + t.weightedAmount, 0);
  const confidenceRatio = totalRaw > 0 ? Math.round((totalWeighted / totalRaw) * 100) : 0;
  const maxTierAmount = Math.max(...tiers.map((t) => t.amount), 1);

  const focused = tiers.find((t) => t.id === activeId);

  // Concentric radial semi-arch geometry with spacious inner cavity
  const cx = 160;
  const cy = 156;
  const radii = [132, 111, 90, 69];

  return (
    <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col justify-between gap-4">
      <div>
        <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white">
          Revenue certainty layers
        </h2>
        <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5">
          90-day expected inflows grouped by close & collection confidence
        </p>
      </div>

      {/* Concentric Semi-Arch Radial Gauge */}
      <div className="flex flex-col items-center">
        <svg
          viewBox="0 0 320 172"
          className="w-full max-w-[320px] h-auto"
          role="img"
          aria-label="Concentric revenue certainty gauge"
          onMouseLeave={() => setActiveId(null)}
        >
          {tiers.map((t, idx) => {
            const r = radii[idx];
            const arcLen = Math.PI * r;
            const share = Math.max(0.08, Math.min(1, t.amount / maxTierAmount));
            const dash = share * arcLen;
            const isDim = activeId !== null && activeId !== t.id;
            const d = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`;
            const strokeColor = isDark ? t.darkColor : t.color;

            return (
              <g
                key={t.id}
                onMouseEnter={() => setActiveId(t.id)}
                className="cursor-pointer"
                opacity={isDim ? 0.25 : 1}
                style={{ transition: 'opacity 160ms ease' }}
              >
                {/* Track */}
                <path
                  d={d}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.08"
                  strokeWidth="11"
                  strokeLinecap="round"
                />
                {/* Value Arc */}
                <path
                  d={d}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeDasharray={`${dash.toFixed(1)} ${arcLen.toFixed(1)}`}
                />
              </g>
            );
          })}

          {/* Center Summary Figure */}
          <text
            x={cx}
            y={cy - 18}
            textAnchor="middle"
            fontSize="21"
            fontWeight="700"
            className="fill-[#111e22] dark:fill-white tabular-nums"
          >
            {focused ? formatCompactINR(focused.weightedAmount) : `${confidenceRatio}%`}
          </text>
          <text
            x={cx}
            y={cy - 2}
            textAnchor="middle"
            fontSize="10"
            className="fill-[#5e7379] dark:fill-[#9cb2b7]"
          >
            {focused ? `${focused.label} · ${focused.weightPct}%` : 'Weighted certainty'}
          </text>
        </svg>

        {/* Tier Breakdown Rows */}
        <div className="w-full divide-y divide-black/[0.05] dark:divide-white/[0.06] mt-1">
          {tiers.map((t) => {
            const isActive = activeId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onMouseEnter={() => setActiveId(t.id)}
                onMouseLeave={() => setActiveId(null)}
                onClick={() => setActiveId((prev) => (prev === t.id ? null : t.id))}
                className={`w-full py-2.5 flex items-center justify-between gap-3 text-left transition-opacity cursor-pointer ${
                  activeId && !isActive ? 'opacity-45' : 'opacity-100'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: isDark ? t.darkColor : t.color }}
                  />
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[#111e22] dark:text-white leading-snug">
                      {t.label}{' '}
                      <span className="font-normal text-[#6d8288] dark:text-[#8ea5aa] tabular-nums">
                        · {t.weightPct}%
                      </span>
                    </div>
                    <div className="text-[11px] text-[#5e7379] dark:text-[#9cb2b7] truncate">
                      {t.summary} ({t.itemsCount})
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <div className="text-[13px] font-semibold text-[#111e22] dark:text-white">
                    {formatCompactINR(t.weightedAmount)}
                  </div>
                  <div className="text-[10.5px] text-[#6d8288] dark:text-[#8ea5aa]">
                    of {formatCompactINR(t.amount)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-2 border-t border-black/[0.05] dark:border-white/[0.07] flex items-center justify-between text-[12px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
        <span>Risk-adjusted 90d revenue</span>
        <span className="font-semibold text-[#0F766E] dark:text-[#45D1C2]">
          {formatCurrency(totalWeighted, 0)}
        </span>
      </div>
    </section>
  );
};
