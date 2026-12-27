import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Search,
  SlidersHorizontal,
  CreditCard,
  Building2,
  Cloud,
  Users,
  Landmark,
  Layers,
  Store,
  Briefcase,
  CheckCircle2,
  Clock,
  ArrowDownLeft,
  ArrowUpRight,
  X,
} from 'lucide-react';
import { TransactionItem, formatCurrency } from '../data/financeData';

export const MerchantBadge: React.FC<{ tx: TransactionItem; size?: 'sm' | 'md' }> = ({
  tx,
  size = 'md',
}) => {
  const isIncoming = tx.amount > 0;
  const dim = size === 'sm' ? 'w-9 h-9' : 'w-11 h-11';

  const renderGlyph = () => {
    switch (tx.logoType) {
      case 'client':
        return <Briefcase className="w-4 h-4 text-[#1d6e75] dark:text-[#45D1C2]" />;
      case 'transfer':
        return <CreditCard className="w-5 h-5 text-white" strokeWidth={1.8} />;
      case 'cloud':
        return <Cloud className="w-4 h-4 text-[#506a73] dark:text-[#9fc4cc]" />;
      case 'payroll':
        return <Users className="w-4 h-4 text-[#B45309] dark:text-[#F6B95E]" />;
      case 'tax':
        return <Landmark className="w-4 h-4 text-[#B45309] dark:text-[#F6B95E]" />;
      case 'software':
        return <Layers className="w-4 h-4 text-[#2c5d63] dark:text-[#7ccfd5]" />;
      case 'office':
        return <Building2 className="w-4 h-4 text-[#4a6268] dark:text-[#a8bcc0]" />;
      case 'vendor':
      default:
        return <Store className="w-4 h-4 text-[#4a6268] dark:text-[#a8bcc0]" />;
    }
  };

  const bgClass =
    tx.logoType === 'transfer'
      ? 'bg-[#2a737a] dark:bg-[#3f646b]'
      : 'bg-white/90 dark:bg-white/10';

  return (
    <div className={`relative ${dim} shrink-0`}>
      <div
        className={`w-full h-full rounded-full flex items-center justify-center shadow-[0_3px_10px_-3px_rgba(18,46,52,0.16)] border border-white/80 dark:border-white/10 ${bgClass}`}
      >
        {renderGlyph()}
      </div>
      <span
        aria-hidden="true"
        className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center border border-white dark:border-[#1a292e] ${
          isIncoming
            ? 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]'
            : 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]'
        }`}
      >
        {isIncoming ? (
          <ArrowUpRight className="w-2.5 h-2.5" strokeWidth={2.6} />
        ) : (
          <ArrowDownLeft className="w-2.5 h-2.5" strokeWidth={2.6} />
        )}
      </span>
    </div>
  );
};

interface TransactionHistoryCardProps {
  transactions: TransactionItem[];
  onSelectTransaction: (tx: TransactionItem) => void;
  onViewAll: () => void;
}

type TxFilter = 'All' | 'Success' | 'Pending' | 'Income' | 'Expense';

const FILTERS: TxFilter[] = ['All', 'Success', 'Pending', 'Income', 'Expense'];

export const TransactionHistoryCard: React.FC<TransactionHistoryCardProps> = ({
  transactions,
  onSelectTransaction,
  onViewAll,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<TxFilter>('All');
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setFilterMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (
        q &&
        !tx.merchant.toLowerCase().includes(q) &&
        !tx.category.toLowerCase().includes(q) &&
        !tx.note.toLowerCase().includes(q) &&
        !tx.status.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (filter === 'Success') return tx.status === 'Success';
      if (filter === 'Pending') return tx.status === 'Incomplete' || tx.status === 'Pending';
      if (filter === 'Income') return tx.amount > 0;
      if (filter === 'Expense') return tx.amount < 0;
      return true;
    });
  }, [transactions, query, filter]);

  const todayList = filtered.filter((t) => t.dateGroup === 'Today');
  const yesterdayList = filtered.filter((t) => t.dateGroup === 'Yesterday');
  const earlierList = filtered.filter(
    (t) => t.dateGroup !== 'Today' && t.dateGroup !== 'Yesterday'
  );

  return (
    <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col h-full">
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <button
          type="button"
          onClick={onViewAll}
          className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white hover:text-[#1d6e75] dark:hover:text-[#7ccfd5] transition-colors text-left truncate cursor-pointer"
        >
          Recent transactions
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {searchOpen ? (
            <div className="flex items-center gap-1 bg-white/85 dark:bg-white/10 border border-white dark:border-white/15 rounded-full px-2.5 py-1">
              <Search className="w-3.5 h-3.5 text-[#5b7177] dark:text-[#a8bcc0]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                autoFocus
                className="w-20 text-[12px] bg-transparent text-[#111e22] dark:text-white placeholder:text-[#7a8f95] focus:outline-none"
              />
              <button
                type="button"
                aria-label="Close search"
                onClick={() => {
                  setQuery('');
                  setSearchOpen(false);
                }}
                className="text-[#6a7e84] hover:text-[#111e22] dark:hover:text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search transactions"
              className="w-9 h-9 rounded-xl bg-white/70 dark:bg-white/10 border border-white/85 dark:border-white/12 flex items-center justify-center text-[#283f45] dark:text-[#d6e5e8] hover:bg-white dark:hover:bg-white/15 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          )}

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setFilterMenuOpen((o) => !o)}
              className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-xl border text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter !== 'All'
                  ? 'bg-[#2c5d63] text-white border-transparent'
                  : 'bg-white/70 dark:bg-white/10 text-[#1b2f35] dark:text-[#edf3f4] border-white/85 dark:border-white/12 hover:bg-white dark:hover:bg-white/15'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{filter === 'All' ? 'Filters' : filter}</span>
            </button>
            {filterMenuOpen && (
              <div className="absolute right-0 mt-2 w-36 rounded-2xl bg-white/95 dark:bg-[#1a292e]/95 backdrop-blur-xl border border-black/5 dark:border-white/10 shadow-xl py-1.5 z-20">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setFilter(f);
                      setFilterMenuOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-1.5 text-[13px] transition-colors cursor-pointer ${
                      filter === f
                        ? 'font-semibold text-[#1d6e75] dark:text-[#7ccfd5] bg-[#1d6e75]/8 dark:bg-white/10'
                        : 'text-[#31484e] dark:text-[#cbdadd] hover:bg-black/[0.04] dark:hover:bg-white/5'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Grouped transaction list */}
      <div className="flex-1 flex flex-col justify-start overflow-y-auto reditus-scroll min-h-[210px] pr-0.5">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-[13px] font-medium text-[#4e656b] dark:text-[#a8bcc0]">
              No matching transactions
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('All');
              }}
              className="mt-2 text-[12px] font-semibold text-[#1d6e75] dark:text-[#7ccfd5] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="flex flex-col">
            {todayList.length > 0 && (
              <div>
                <div className="flex items-center justify-between px-2 py-1.5 bg-black/[0.03] dark:bg-white/[0.04] rounded-lg text-[11.5px] font-medium text-[#5f747a] dark:text-[#9ab0b5] mb-1">
                  <span>Today</span>
                  <span className="tabular-nums">
                    {todayList.length} transaction{todayList.length === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {todayList.map((tx) => (
                    <TransactionRow key={tx.id} tx={tx} onClick={() => onSelectTransaction(tx)} />
                  ))}
                </div>
              </div>
            )}

            {yesterdayList.length > 0 && (
              <div className="mt-2">
                <div className="flex items-center justify-between px-2 py-1.5 bg-black/[0.03] dark:bg-white/[0.04] rounded-lg text-[11.5px] font-medium text-[#5f747a] dark:text-[#9ab0b5] mb-1">
                  <span>Yesterday</span>
                  <span className="tabular-nums">
                    {yesterdayList.length} transaction{yesterdayList.length === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {yesterdayList.map((tx) => (
                    <TransactionRow key={tx.id} tx={tx} onClick={() => onSelectTransaction(tx)} />
                  ))}
                </div>
              </div>
            )}

            {earlierList.length > 0 && (
              <div className="mt-2">
                <div className="flex items-center justify-between px-2 py-1.5 bg-black/[0.03] dark:bg-white/[0.04] rounded-lg text-[11.5px] font-medium text-[#5f747a] dark:text-[#9ab0b5] mb-1">
                  <span>Earlier this week</span>
                  <span className="tabular-nums">
                    {earlierList.length} transaction{earlierList.length === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {earlierList.map((tx) => (
                    <TransactionRow key={tx.id} tx={tx} onClick={() => onSelectTransaction(tx)} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

const TransactionRow: React.FC<{ tx: TransactionItem; onClick: () => void }> = ({ tx, onClick }) => {
  const isIncome = tx.amount > 0;
  const formattedAmt = isIncome
    ? formatCurrency(tx.amount, 0)
    : `- ${formatCurrency(Math.abs(tx.amount), 0)}`;

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-between gap-2.5 py-3 px-1.5 text-left rounded-xl hover:bg-white/45 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
    >
      <div className="flex items-center gap-3 min-w-0">
        <MerchantBadge tx={tx} />
        <div className="min-w-0">
          <div className="text-[14px] font-semibold text-[#111e22] dark:text-white truncate">
            {tx.merchant}
          </div>
          <div className="text-[11.5px] text-[#667b81] dark:text-[#9ab0b5] tabular-nums">
            {tx.category} · {tx.time}
          </div>
        </div>
      </div>

      <div
        className={`text-[13.5px] font-semibold tabular-nums whitespace-nowrap shrink-0 ${
          isIncome
            ? 'text-[#0F766E] dark:text-[#45D1C2]'
            : 'text-[#152429] dark:text-[#f0f5f6]'
        }`}
      >
        {formattedAmt}
      </div>

      <span
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 ${
          tx.status === 'Success'
            ? 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F766E]/30 dark:text-[#45D1C2]'
            : 'bg-[#FEF3DF] text-[#B45309] border border-dashed border-[#D97706] dark:bg-[#B45309]/25 dark:text-[#F6B95E] dark:border-[#D97706]/60'
        }`}
      >
        {tx.status === 'Success' ? (
          <CheckCircle2 className="w-3 h-3 shrink-0" />
        ) : (
          <Clock className="w-3 h-3 shrink-0" />
        )}
        <span>{tx.status}</span>
      </span>
    </button>
  );
};
