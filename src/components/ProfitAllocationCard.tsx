import React, { useMemo } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { formatCurrency, formatCompactINR } from '../data/financeData';
import { RadialAllocationChart, type RadialAllocationDatum } from './ui/radial-allocation-chart';

interface ProfitAllocationCardProps {
  netProfit: number;
  companyRetainedPct?: number;
  onExpand: () => void;
}

export const ProfitAllocationCard: React.FC<ProfitAllocationCardProps> = ({
  netProfit,
  companyRetainedPct = 40,
  onExpand,
}) => {
  const foundersPct = Math.max(0, 100 - companyRetainedPct);

  const allocationItems = useMemo(
    () => [
      { id: 'distributable', label: 'Founders (4 × 25%)', pct: foundersPct, color: '#0F766E' },
      { id: 'company', label: 'Company Retained', pct: companyRetainedPct, color: '#2A9D8F' },
    ],
    [companyRetainedPct, foundersPct]
  );

  const data = useMemo<RadialAllocationDatum[]>(
    () =>
      [...allocationItems]
        .reverse()
        .map((slice) => ({
          id: slice.id,
          label: slice.label,
          pct: slice.pct,
          amount: Math.round((netProfit * slice.pct) / 100),
          fill: slice.color,
        })),
    [allocationItems, netProfit]
  );

  const legendItems = useMemo(
    () =>
      allocationItems.map((slice) => ({
        ...slice,
        amount: Math.round((netProfit * slice.pct) / 100),
      })),
    [allocationItems, netProfit]
  );

  return (
    <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div>
          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white">
            Profit allocation
          </h2>
          <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5">
            {foundersPct}% founders · {companyRetainedPct}% company retained
          </p>
        </div>
        <button
          type="button"
          onClick={onExpand}
          title="Open Partner Profit Allocation"
          aria-label="Open Partner Profit Allocation"
          className="w-8 h-8 rounded-full flex items-center justify-center text-[#3f575d] dark:text-[#b4c6ca] hover:bg-white/70 dark:hover:bg-white/10 hover:text-[#111e22] dark:hover:text-white transition-colors cursor-pointer shrink-0"
        >
          <ArrowUpRight className="w-[18px] h-[18px]" />
        </button>
      </div>

      <div className="flex-1 flex flex-col sm:flex-row xl:flex-col 2xl:flex-row items-center justify-center gap-5 my-auto py-1">
        <RadialAllocationChart
          data={data}
          size={196}
          ariaLabel="Profit allocation radial bar chart"
        />

        <div className="flex flex-col gap-2.5 w-full sm:w-auto xl:w-full 2xl:w-auto min-w-[148px]">
          {legendItems.map((seg) => (
            <div
              key={seg.id}
              className="flex items-center justify-between gap-3 px-3 py-1.5 rounded-xl bg-white/45 dark:bg-white/[0.04]"
            >
              <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[#1c3036] dark:text-[#e6eff1]">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                {seg.label}
              </span>
              <span className="inline-flex items-center gap-2 tabular-nums">
                <span className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">
                  {formatCompactINR(seg.amount)}
                </span>
                <span className="text-[12.5px] font-semibold text-[#111e22] dark:text-white">
                  {seg.pct}%
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-[12px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
        <span>Total net profit pool</span>
        <span className="font-semibold text-[#111e22] dark:text-white">
          {formatCurrency(netProfit, 0)}
        </span>
      </div>
    </section>
  );
};
