import React, { useState } from 'react';
import {
  REVENUE_BREAKDOWN,
  EXPENSE_BREAKDOWN,
  formatCompactINR,
} from '../data/financeData';

interface SpendingBreakdownCardProps {
  scale: number;
}

export const SpendingBreakdownCard: React.FC<SpendingBreakdownCardProps> = ({
  scale,
}) => {
  const [mode, setMode] = useState<'revenue' | 'expenses'>('revenue');
  const source = mode === 'revenue' ? REVENUE_BREAKDOWN : EXPENSE_BREAKDOWN;
  const [selectedId, setSelectedId] = useState<string>(source[0].id);

  const slices = source.map((s) => ({
    ...s,
    amount: Math.round(s.amount * scale),
  }));

  const activeSlice = slices.find((s) => s.id === selectedId) || slices[0];
  const heights = ['100%', '72%', '52%', '36%'];

  const switchMode = (next: 'revenue' | 'expenses') => {
    setMode(next);
    setSelectedId(next === 'revenue' ? REVENUE_BREAKDOWN[0].id : EXPENSE_BREAKDOWN[0].id);
  };

  return (
    <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white truncate">
          {mode === 'revenue' ? 'Revenue mix' : 'Expense mix'}
        </h2>
        <div className="inline-flex items-center p-0.5 rounded-full bg-white/65 dark:bg-white/10 border border-white/80 dark:border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => switchMode('revenue')}
            className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'revenue'
                ? 'bg-[#25747b] text-white'
                : 'text-[#4f656b] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
            }`}
          >
            Revenue
          </button>
          <button
            type="button"
            onClick={() => switchMode('expenses')}
            className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'expenses'
                ? 'bg-[#25747b] text-white'
                : 'text-[#4f656b] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
            }`}
          >
            Expenses
          </button>
        </div>
      </div>

      {/* Stepped Vertical Column Chart */}
      <div className="relative flex-1 flex items-end pt-3 min-h-[210px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-[26px] left-0 flex items-center justify-end z-10"
        >
          <div className="flex-1 border-t border-dashed border-[#4e8086]/45 dark:border-[#8fd0d5]/40 ml-14 mr-2" />
          <span className="px-3 py-1 rounded-full bg-[#1e6f77] text-white text-[11.5px] font-medium shadow-[0_6px_16px_-6px_rgba(30,111,119,0.55)] whitespace-nowrap shrink-0">
            {activeSlice.category}
          </span>
        </div>

        <div className="w-full h-[210px] grid grid-cols-4 gap-2.5 xl:gap-3.5 items-end">
          {slices.map((slice, idx) => {
            const isSelected = slice.id === activeSlice.id;
            return (
              <button
                key={slice.id}
                type="button"
                onClick={() => setSelectedId(slice.id)}
                onMouseEnter={() => setSelectedId(slice.id)}
                style={{ height: heights[idx] }}
                aria-label={`${slice.category}: ${slice.percent} percent, ${formatCompactINR(slice.amount)}`}
                className={`group relative min-h-[70px] rounded-[16px] bg-gradient-to-b ${slice.gradientClass} flex flex-col items-center justify-between py-3 px-1.5 transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e6f77] ${
                  isSelected
                    ? 'translate-y-[-3px] shadow-lg'
                    : 'opacity-92 hover:opacity-100 hover:translate-y-[-2px]'
                }`}
              >
                <span
                  className={`text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-full bg-white/25 ${slice.badgeTextColor}`}
                >
                  {slice.percent}%
                </span>
                <div className="flex flex-col items-center w-full">
                  <span
                    className={`text-[10.5px] font-semibold tabular-nums tracking-tight whitespace-nowrap ${slice.textColor}`}
                  >
                    {formatCompactINR(slice.amount)}
                  </span>
                  <span
                    className={`w-5 h-[1.5px] rounded-full mt-1 opacity-55 ${
                      idx === 0 ? 'bg-white' : 'bg-current'
                    }`}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
