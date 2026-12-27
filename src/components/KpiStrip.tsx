import React from 'react';
import { Landmark, TrendingUp, Receipt, BadgeIndianRupee, GripVertical } from 'lucide-react';
import { formatCurrency } from '../data/financeData';

interface KpiStripProps {
  totalBalance: number;
  revenue: number;
  expenses: number;
  netProfit: number;
  onCardClick?: (metric: 'balance' | 'revenue' | 'expenses' | 'profit') => void;
}

const DOT_GRID = [0, 1, 2, 3, 4, 5];

export const KpiStrip: React.FC<KpiStripProps> = ({
  totalBalance,
  revenue,
  expenses,
  netProfit,
  onCardClick,
}) => {
  const items: {
    key: 'balance' | 'revenue' | 'expenses' | 'profit';
    label: string;
    value: number;
    icon: React.ReactNode;
    badgeClass: string;
  }[] = [
    {
      key: 'balance',
      label: 'Total balance',
      value: totalBalance,
      icon: <Landmark className="w-[19px] h-[19px] text-white" strokeWidth={1.85} />,
      badgeClass: 'bg-[#0F766E] ring-1 ring-inset ring-white/20 shadow-[0_8px_18px_-6px_rgba(15,118,110,0.5)]',
    },
    {
      key: 'revenue',
      label: 'Revenue',
      value: revenue,
      icon: <TrendingUp className="w-[19px] h-[19px] text-white" strokeWidth={2} />,
      badgeClass: 'bg-[#2A9D8F] ring-1 ring-inset ring-white/20 shadow-[0_8px_18px_-6px_rgba(42,157,143,0.5)]',
    },
    {
      key: 'expenses',
      label: 'Expenses',
      value: expenses,
      icon: <Receipt className="w-[19px] h-[19px] text-white" strokeWidth={1.85} />,
      badgeClass: 'bg-[#B45309] ring-1 ring-inset ring-white/20 shadow-[0_8px_18px_-6px_rgba(180,83,9,0.5)]',
    },
    {
      key: 'profit',
      label: 'Net profit',
      value: netProfit,
      icon: <BadgeIndianRupee className="w-[19px] h-[19px] text-white" strokeWidth={1.85} />,
      badgeClass: 'bg-[#E8663A] ring-1 ring-inset ring-white/20 shadow-[0_8px_18px_-6px_rgba(232,102,58,0.5)]',
    },
  ];

  return (
    <section
      aria-label="Key Business Metrics"
      className="glass-panel rounded-[22px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.07] overflow-hidden"
    >
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => onCardClick?.(item.key)}
          className="group relative flex flex-col justify-between p-5 lg:px-6 lg:py-5 xl:px-7 xl:py-6 text-left min-h-[120px] xl:min-h-[136px] transition-colors duration-150 hover:bg-white/35 dark:hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F766E] cursor-pointer"
        >
          <div className="flex items-start justify-between gap-3 w-full">
            <span className="text-[13.5px] xl:text-[14.5px] font-medium leading-snug text-[#52525B] dark:text-[#B4C3CB]">
              {item.label}
            </span>
            <span
              className={`w-10 h-10 xl:w-11 xl:h-11 rounded-[13px] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${item.badgeClass}`}
            >
              {item.icon}
            </span>
          </div>

          <div className="flex items-end justify-between gap-2 w-full mt-3">
            <span className="font-mono-num text-[clamp(1.35rem,1.8vw,2rem)] font-medium tracking-[-0.03em] text-[#171B1E] dark:text-[#EEF3F5] leading-none truncate">
              {formatCurrency(item.value, 0)}
            </span>
            <span
              aria-hidden="true"
              className="grid grid-cols-2 gap-[3px] opacity-35 group-hover:opacity-65 transition-opacity pb-0.5 shrink-0"
            >
              {DOT_GRID.map((dot) => (
                <span
                  key={dot}
                  className="w-[3px] h-[3px] rounded-full bg-[#3a5258] dark:bg-white/70"
                />
              ))}
              <GripVertical className="sr-only" />
            </span>
          </div>
        </button>
      ))}
    </section>
  );
};
