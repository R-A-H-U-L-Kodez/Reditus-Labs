import React from 'react';
import { Wallet, ArrowDownToLine, Compass, TrendingUp, GripVertical } from 'lucide-react';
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
      icon: <Wallet className="w-[18px] h-[18px] text-white" strokeWidth={2} />,
      badgeClass: 'bg-[#0F766E] shadow-[0_8px_18px_-6px_rgba(15,118,110,0.5)]',
    },
    {
      key: 'revenue',
      label: 'Revenue',
      value: revenue,
      icon: <ArrowDownToLine className="w-[18px] h-[18px] text-white" strokeWidth={2} />,
      badgeClass: 'bg-[#2A9D8F] shadow-[0_8px_18px_-6px_rgba(42,157,143,0.5)]',
    },
    {
      key: 'expenses',
      label: 'Expenses',
      value: expenses,
      icon: <Compass className="w-[18px] h-[18px] text-white" strokeWidth={2} />,
      badgeClass: 'bg-[#B45309] shadow-[0_8px_18px_-6px_rgba(180,83,9,0.5)]',
    },
    {
      key: 'profit',
      label: 'Net profit',
      value: netProfit,
      icon: <TrendingUp className="w-[18px] h-[18px] text-white" strokeWidth={2} />,
      badgeClass: 'bg-[#D97706] shadow-[0_8px_18px_-6px_rgba(217,119,6,0.5)]',
    },
  ];

  return (
    <section
      aria-label="Key Business Metrics"
      className="glass-surface rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.07] overflow-hidden"
    >
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => onCardClick?.(item.key)}
          className="group relative flex flex-col justify-between p-5 lg:px-6 lg:py-5 xl:px-7 xl:py-6 text-left min-h-[120px] xl:min-h-[136px] transition-colors duration-150 hover:bg-white/35 dark:hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1d6e75] cursor-pointer"
        >
          <div className="flex items-start justify-between gap-3 w-full">
            <span className="text-[14px] xl:text-[15px] font-medium leading-snug text-[#465c62] dark:text-[#b4c6ca]">
              {item.label}
            </span>
            <span
              className={`w-10 h-10 xl:w-11 xl:h-11 rounded-[13px] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${item.badgeClass}`}
            >
              {item.icon}
            </span>
          </div>

          <div className="flex items-end justify-between gap-2 w-full mt-3">
            <span className="text-[clamp(1.5rem,1.95vw,2.2rem)] font-semibold tracking-[-0.03em] text-[#111e22] dark:text-white tabular-nums leading-none truncate">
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
