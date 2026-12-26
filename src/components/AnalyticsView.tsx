import React, { useState } from 'react';
import {
  MONTHLY_COMPARISON,
  REVENUE_BREAKDOWN,
  EXPENSE_BREAKDOWN,
  formatCurrency,
  formatCompactINR,
} from '../data/financeData';

export const AnalyticsView: React.FC = () => {
  const [hoveredMonth, setHoveredMonth] = useState<string>('Dec');
  const maxVal = 2000000;
  const active =
    MONTHLY_COMPARISON.find((m) => m.month === hoveredMonth) ||
    MONTHLY_COMPARISON[MONTHLY_COMPARISON.length - 1];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Monthly Revenue vs Expenses Bar Comparison */}
      <section className="lg:col-span-2 glass-surface rounded-[24px] p-6 flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white">
              Revenue vs expenses
            </h2>
            <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5 tabular-nums">
              {active.month}: {formatCurrency(active.income, 0)} in ·{' '}
              {formatCurrency(active.expense, 0)} out · Net{' '}
              {formatCurrency(active.income - active.expense, 0)}
            </p>
          </div>
          <div className="flex items-center gap-4 text-[12px] font-medium text-[#52686e] dark:text-[#b4c6ca]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#1f7077]" />
              Revenue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#D97706]" />
              Expenses
            </span>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-6 gap-3 sm:gap-5 items-end min-h-[250px] pt-4 border-b border-black/[0.06] dark:border-white/[0.08] pb-3">
          {MONTHLY_COMPARISON.map((m) => {
            const incH = Math.round((m.income / maxVal) * 200);
            const expH = Math.round((m.expense / maxVal) * 200);
            const isActive = m.month === hoveredMonth;
            return (
              <button
                key={m.month}
                type="button"
                onMouseEnter={() => setHoveredMonth(m.month)}
                onClick={() => setHoveredMonth(m.month)}
                className="flex flex-col items-center gap-2 group cursor-pointer focus-visible:outline-none"
              >
                <div className="flex items-end gap-1.5 h-[205px]">
                  <div
                    style={{ height: `${incH}px` }}
                    className={`w-4 sm:w-7 rounded-t-lg bg-gradient-to-t from-[#1a6168] to-[#4ba3a8] transition-opacity ${
                      isActive ? 'opacity-100' : 'opacity-72 group-hover:opacity-95'
                    }`}
                  />
                  <div
                    style={{ height: `${expH}px` }}
                    className={`w-4 sm:w-7 rounded-t-lg bg-gradient-to-t from-[#B45309] to-[#F6B95E] transition-opacity ${
                      isActive ? 'opacity-100' : 'opacity-72 group-hover:opacity-95'
                    }`}
                  />
                </div>
                <span
                  className={`text-[12px] ${
                    isActive
                      ? 'font-semibold text-[#111e22] dark:text-white'
                      : 'text-[#5e7379] dark:text-[#9cb2b7]'
                  }`}
                >
                  {m.month}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Revenue & Expense Share Explorer */}
      <section className="glass-surface rounded-[24px] p-6 flex flex-col justify-between gap-6">
        <div>
          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white mb-4">
            Revenue streams
          </h2>
          <div className="flex flex-col gap-3">
            {REVENUE_BREAKDOWN.map((slice) => (
              <div key={slice.id} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between text-[13px]">
                  <span className="font-medium text-[#1b2f35] dark:text-[#e6eff1]">
                    {slice.category}
                  </span>
                  <span className="font-semibold text-[#111e22] dark:text-white tabular-nums">
                    {formatCompactINR(slice.amount)} · {slice.percent}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-white/70 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${slice.gradientClass}`}
                    style={{ width: `${slice.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08]">
          <h3 className="text-[15px] font-semibold text-[#111e22] dark:text-white mb-3">
            Top cost centers
          </h3>
          <div className="flex flex-col gap-2.5">
            {EXPENSE_BREAKDOWN.map((slice) => (
              <div key={slice.id} className="flex items-center justify-between text-[12.5px]">
                <span className="text-[#52686e] dark:text-[#b4c6ca]">{slice.category}</span>
                <span className="font-semibold text-[#111e22] dark:text-white tabular-nums">
                  {formatCompactINR(slice.amount)} ({slice.percent}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
