import React, { useState } from 'react';
import { formatCompactINR, formatCurrency } from '../../data/financeData';

interface FounderOutlookCardProps {
  projectedNet90d: number;
  projectedRevenue90d: number;
  companyRetainedPct: number;
  monthlyBurn: number;
  currentReserve: number;
  reserveMonths: number;
}

const FOUNDER_INITIALS = [
  { initials: 'RB', name: 'Rahul' },
  { initials: 'RJ', name: 'Ronnie' },
  { initials: 'JJ', name: 'John' },
  { initials: 'AS', name: 'Ashwath' },
];

export const FounderOutlookCard: React.FC<FounderOutlookCardProps> = ({
  projectedNet90d,
  projectedRevenue90d,
  companyRetainedPct,
  monthlyBurn,
  currentReserve,
  reserveMonths,
}) => {
  const [quarterTarget, setQuarterTarget] = useState(4500000);

  const safeNet = Math.max(0, projectedNet90d);
  const retainedAmount = Math.round((safeNet * companyRetainedPct) / 100);
  const poolPct = Math.max(0, 100 - companyRetainedPct);
  const founderPool = Math.max(0, safeNet - retainedAmount);
  const perFounder = Math.round(founderPool / 4);

  const targetReserve = Math.round(monthlyBurn * reserveMonths);
  const futureReserve = currentReserve + retainedAmount;
  const reserveCoveragePct =
    targetReserve > 0 ? Math.min(100, Math.round((futureReserve / targetReserve) * 100)) : 100;

  const targetPct = quarterTarget > 0 ? Math.round((projectedRevenue90d / quarterTarget) * 100) : 0;
  const targetGap = projectedRevenue90d - quarterTarget;

  return (
    <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col justify-between gap-5">
      <div>
        <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white">
          Next-quarter profit outlook
        </h2>
        <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5 tabular-nums">
          Projected {companyRetainedPct}% retained · {poolPct}% distributed across 4 founders
        </p>
      </div>

      {/* Quarterly Revenue Target Track */}
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2 text-[12.5px] tabular-nums">
          <span className="font-medium text-[#42585e] dark:text-[#b4c6ca]">
            Quarterly revenue target
          </span>
          <span
            className={`font-semibold ${
              targetGap >= 0
                ? 'text-[#0F766E] dark:text-[#45D1C2]'
                : 'text-[#B45309] dark:text-[#F6B95E]'
            }`}
          >
            {targetPct}% · {targetGap >= 0 ? 'Ahead ' : 'Gap '}
            {formatCompactINR(Math.abs(targetGap))}
          </span>
        </div>

        <div className="relative h-3 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.09] overflow-hidden">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${
              targetGap >= 0 ? 'bg-[#0F766E] dark:bg-[#45D1C2]' : 'bg-[#D97706] dark:bg-[#F6B95E]'
            }`}
            style={{ width: `${Math.max(4, Math.min(100, targetPct))}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-3 text-[11.5px] text-[#6d8288] dark:text-[#8ea5aa] tabular-nums">
          <span>Projected {formatCompactINR(projectedRevenue90d)}</span>
          <div className="flex items-center gap-2">
            <input
              type="range"
              aria-label="Quarterly revenue target"
              min={2000000}
              max={9000000}
              step={250000}
              value={quarterTarget}
              onChange={(e) => setQuarterTarget(Number(e.target.value))}
              className="w-24 accent-[#0F766E] cursor-pointer h-1.5"
            />
            <span className="font-semibold text-[#111e22] dark:text-white">
              {formatCompactINR(quarterTarget)}
            </span>
          </div>
        </div>
      </div>

      {/* Proportional Allocation Split Ribbon */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between text-[12px] tabular-nums">
          <span className="font-medium text-[#42585e] dark:text-[#b4c6ca]">
            Est. 90-day net surplus
          </span>
          <span className="text-[16px] font-semibold text-[#111e22] dark:text-white">
            {formatCurrency(safeNet, 0)}
          </span>
        </div>

        <div className="h-9 w-full rounded-[12px] overflow-hidden flex gap-0.5 text-[11px] font-semibold tabular-nums">
          <div
            className="bg-[#112a31] dark:bg-[#0F766E] text-white flex items-center justify-center px-2 transition-[width] duration-300 truncate"
            style={{ width: `${Math.max(18, companyRetainedPct)}%` }}
            title={`Company retained: ${formatCurrency(retainedAmount, 0)}`}
          >
            {companyRetainedPct}% Reserve
          </div>
          <div
            className="bg-[#2A9D8F] text-white flex items-center justify-center px-2 transition-[width] duration-300 truncate"
            style={{ width: `${Math.max(18, poolPct)}%` }}
            title={`Founder pool: ${formatCurrency(founderPool, 0)}`}
          >
            {poolPct}% Founders
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 pt-1">
          {FOUNDER_INITIALS.map((f) => (
            <div key={f.initials} className="text-center py-2 rounded-[12px] bg-black/[0.03] dark:bg-white/[0.04]">
              <div className="text-[11px] font-medium text-[#5e7379] dark:text-[#9cb2b7]">
                {f.name}
              </div>
              <div className="text-[12.5px] font-semibold text-[#0F766E] dark:text-[#45D1C2] tabular-nums mt-0.5">
                {formatCompactINR(perFounder)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Reserve Runway Impact Footer */}
      <div className="pt-3 border-t border-black/[0.05] dark:border-white/[0.07] flex items-center justify-between gap-3 text-[12px] tabular-nums">
        <div>
          <span className="text-[#5e7379] dark:text-[#9cb2b7]">War chest post-quarter</span>
          <div className="font-semibold text-[#111e22] dark:text-white">
            {formatCompactINR(futureReserve)}{' '}
            <span className="font-normal text-[#6d8288] dark:text-[#8ea5aa]">
              (+{formatCompactINR(retainedAmount)})
            </span>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[#5e7379] dark:text-[#9cb2b7]">{reserveMonths}mo target</span>
          <div className="font-semibold text-[#0F766E] dark:text-[#45D1C2]">
            {reserveCoveragePct}% funded
          </div>
        </div>
      </div>
    </section>
  );
};
