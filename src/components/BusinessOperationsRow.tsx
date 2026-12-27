import React, { useState } from 'react';
import { Check, Clock, AlertCircle } from 'lucide-react';
import {
  OUTSTANDING_INVOICES,
  INITIAL_REMINDERS,
  SALES_PIPELINE,
  PARTNERS_DATA,
  PaymentReminder,
  formatCurrency,
  formatCompactINR,
} from '../data/financeData';

interface BusinessOperationsRowProps {
  distributableProfit: number;
  poolPct?: number;
}

export const BusinessOperationsRow: React.FC<BusinessOperationsRowProps> = ({
  distributableProfit,
  poolPct = 60,
}) => {
  const [ledgerTab, setLedgerTab] = useState<'invoices' | 'reminders'>('invoices');
  const [reminders, setReminders] = useState<PaymentReminder[]>(INITIAL_REMINDERS);

  const togglePaid = (id: string) => {
    setReminders((prev) =>
      prev.map((item) => (item.id === id ? { ...item, paid: !item.paid } : item))
    );
  };

  const totalPipeline = SALES_PIPELINE.reduce((sum, s) => sum + s.value, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5 xl:gap-6 items-stretch">
      {/* Card 1: Outstanding invoices & Upcoming payments / reminders */}
      <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col justify-between h-full">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white truncate">
              {ledgerTab === 'invoices' ? 'Outstanding invoices' : 'Upcoming payments'}
            </h2>
            <div className="inline-flex items-center p-0.5 rounded-full bg-white/65 dark:bg-white/10 border border-white/80 dark:border-white/10 shrink-0">
              <button
                type="button"
                onClick={() => setLedgerTab('invoices')}
                className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  ledgerTab === 'invoices'
                    ? 'bg-[#25747b] text-white'
                    : 'text-[#4f656b] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
                }`}
              >
                Invoices
              </button>
              <button
                type="button"
                onClick={() => setLedgerTab('reminders')}
                className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  ledgerTab === 'reminders'
                    ? 'bg-[#25747b] text-white'
                    : 'text-[#4f656b] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
                }`}
              >
                Reminders
              </button>
            </div>
          </div>

          {ledgerTab === 'invoices' ? (
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {OUTSTANDING_INVOICES.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-[#111e22] dark:text-white truncate">
                      {inv.client}
                    </div>
                    <div className="text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
                      {inv.number} · {inv.dueLabel}
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0">
                    <span className="text-[13.5px] font-semibold text-[#111e22] dark:text-white tabular-nums">
                      {formatCurrency(inv.amount, 0)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                        inv.status === 'Overdue'
                          ? 'text-[#B45309] dark:text-[#F6B95E]'
                          : inv.status === 'Due Soon'
                            ? 'text-[#b56a25] dark:text-[#f8c492]'
                            : 'text-[#1d6e75] dark:text-[#7ccfd5]'
                      }`}
                    >
                      {inv.status === 'Overdue' ? (
                        <AlertCircle className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {inv.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {reminders.map((rem) => (
                <div
                  key={rem.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => togglePaid(rem.id)}
                      aria-label={rem.paid ? 'Mark unpaid' : 'Mark paid'}
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        rem.paid
                          ? 'bg-[#25747b] border-[#25747b] text-white'
                          : 'bg-white/70 dark:bg-white/10 border-black/15 dark:border-white/20 hover:border-[#25747b]'
                      }`}
                    >
                      {rem.paid && <Check className="w-3.5 h-3.5" />}
                    </button>
                    <div className="min-w-0">
                      <div
                        className={`text-[13.5px] font-semibold truncate ${
                          rem.paid
                            ? 'line-through text-[#6d8288] dark:text-[#7d949a]'
                            : 'text-[#111e22] dark:text-white'
                        }`}
                      >
                        {rem.vendor}
                      </div>
                      <div className="text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                        {rem.category} · {rem.dueLabel}
                      </div>
                    </div>
                  </div>
                  <span className="text-[13.5px] font-semibold text-[#111e22] dark:text-white tabular-nums shrink-0">
                    {formatCurrency(rem.amount, 0)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Card 2: Sales pipeline summary */}
      <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col justify-between h-full">
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white">
              Sales pipeline
            </h2>
            <span className="text-[12.5px] font-semibold text-[#1d6e75] dark:text-[#7ccfd5] tabular-nums">
              {formatCompactINR(totalPipeline)} total
            </span>
          </div>

          <div className="flex flex-col gap-3.5">
            {SALES_PIPELINE.map((stage) => (
              <div key={stage.id} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-2 text-[13px]">
                  <span className="font-medium text-[#1c3036] dark:text-[#e6eff1]">
                    {stage.stage}
                    <span className="text-[#667b81] dark:text-[#9cb2b7] font-normal ml-1.5 tabular-nums">
                      · {stage.deals} deals
                    </span>
                  </span>
                  <span className="font-semibold text-[#111e22] dark:text-white tabular-nums">
                    {formatCompactINR(stage.value)}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-white/70 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width] duration-300"
                    style={{ width: `${stage.sharePct}%`, backgroundColor: stage.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-[12px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
          <span>Weighted win rate</span>
          <span className="font-semibold text-[#111e22] dark:text-white">34.2%</span>
        </div>
      </section>

      {/* Card 3: Partner profit distribution */}
      <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col justify-between h-full">
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white">
              Partner distribution
            </h2>
            <span className="text-[12px] font-medium text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
              {poolPct}% pool
            </span>
          </div>

          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
            {PARTNERS_DATA.map((partner) => {
              const payout = Math.round((distributableProfit * partner.equityPct) / 100);
              return (
                <div
                  key={partner.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#23777e] to-[#74bec2] text-white text-[12px] font-semibold flex items-center justify-center shrink-0">
                      {partner.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold text-[#111e22] dark:text-white truncate">
                        {partner.name}
                      </div>
                      <div className="text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
                        {partner.role} · {partner.equityPct}%
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0">
                    <span className="text-[13.5px] font-semibold text-[#111e22] dark:text-white tabular-nums">
                      {formatCurrency(payout, 0)}
                    </span>
                    <span
                      className={`text-[11px] font-medium ${
                        partner.status === 'Cleared'
                          ? 'text-[#0F766E] dark:text-[#45D1C2]'
                          : 'text-[#1d6e75] dark:text-[#7ccfd5]'
                      }`}
                    >
                      {partner.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-[12px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
          <span>Distributable total</span>
          <span className="font-semibold text-[#111e22] dark:text-white">
            {formatCurrency(distributableProfit, 0)}
          </span>
        </div>
      </section>
    </div>
  );
};
