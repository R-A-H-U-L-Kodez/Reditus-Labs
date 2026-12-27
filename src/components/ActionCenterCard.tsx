import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  X,
  ArrowUpRight,
  ArrowDownLeft,
  Receipt,
  FileText,
  UsersRound,
  CheckCircle2,
} from 'lucide-react';
import { BillingInvoice, computeInvoiceTotals } from '../data/billingData';
import { PaymentRecord } from '../data/paymentsData';
import { ExpenseApprovalStatus, ExpenseRecord } from '../data/expensesData';
import { PartnerProfile } from '../data/partnersData';
import { NavTab, formatCurrency } from '../data/financeData';

interface ActionCenterCardProps {
  invoices: BillingInvoice[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  partners: PartnerProfile[];
  onMarkInvoicePaid: (inv: BillingInvoice, remaining: number) => void;
  onUpdateExpenseStatus: (id: string, status: ExpenseApprovalStatus) => void;
  onNavigate: (tab: NavTab) => void;
}

export const ActionCenterCard: React.FC<ActionCenterCardProps> = ({
  invoices,
  payments,
  expenses,
  partners,
  onMarkInvoicePaid,
  onUpdateExpenseStatus,
  onNavigate,
}) => {
  const [tab, setTab] = useState<'actions' | 'activity'>('actions');

  const overdueOrOpenInvoices = useMemo(
    () =>
      invoices
        .filter((inv) => inv.status === 'Overdue' || inv.status === 'Partially paid')
        .map((inv) => {
          const total = computeInvoiceTotals(inv).total;
          const remaining = Math.max(0, total - inv.paidAmount);
          return { inv, remaining };
        })
        .filter((item) => item.remaining > 0),
    [invoices]
  );

  const pendingExpenses = useMemo(
    () => expenses.filter((e) => e.status === 'Pending'),
    [expenses]
  );

  const pendingPayoutTotal = useMemo(
    () => partners.reduce((sum, p) => sum + p.pendingSettlement, 0),
    [partners]
  );
  const pendingPayoutCount = useMemo(
    () => partners.filter((p) => p.pendingSettlement > 0).length,
    [partners]
  );

  const actionCount =
    overdueOrOpenInvoices.length + pendingExpenses.length + (pendingPayoutCount > 0 ? 1 : 0);

  const liveActivity = useMemo(() => {
    const items: {
      id: string;
      date: string;
      title: string;
      subtitle: string;
      amount: number;
      isIncoming: boolean;
      kind: 'payment' | 'invoice' | 'expense';
      target: NavTab;
    }[] = [];

    for (const p of payments.slice(0, 4)) {
      items.push({
        id: `act-p-${p.id}`,
        date: p.date,
        title: p.counterparty,
        subtitle: `${p.method}${p.invoiceRef ? ` · ${p.invoiceRef}` : ''}`,
        amount: p.amount,
        isIncoming: p.direction === 'Incoming',
        kind: 'payment',
        target: 'Invoices',
      });
    }

    for (const inv of invoices.slice(0, 3)) {
      const total = computeInvoiceTotals(inv).total;
      items.push({
        id: `act-i-${inv.id}`,
        date: inv.issueDate,
        title: inv.client,
        subtitle: `Invoice ${inv.number} · ${inv.status}`,
        amount: total,
        isIncoming: true,
        kind: 'invoice',
        target: 'Invoices',
      });
    }

    for (const ex of expenses.slice(0, 3)) {
      items.push({
        id: `act-e-${ex.id}`,
        date: ex.date,
        title: ex.vendor,
        subtitle: `${ex.category} · ${ex.status}`,
        amount: ex.amount,
        isIncoming: false,
        kind: 'expense',
        target: 'Expenses',
      });
    }

    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  }, [payments, invoices, expenses]);

  return (
    <section className="glass-panel rounded-[20px] p-5 lg:p-6 flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white truncate">
            {tab === 'actions' ? 'Action center' : 'Live activity'}
          </h2>
          {tab === 'actions' && actionCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]">
              {actionCount}
            </span>
          )}
        </div>

        <div className="inline-flex items-center p-0.5 rounded-full bg-black/[0.045] dark:bg-white/[0.08] shrink-0">
          <button
            type="button"
            onClick={() => setTab('actions')}
            className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'actions'
                ? 'bg-[#0F766E] text-white'
                : 'text-[#4f656b] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
            }`}
          >
            Actions
          </button>
          <button
            type="button"
            onClick={() => setTab('activity')}
            className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'activity'
                ? 'bg-[#0F766E] text-white'
                : 'text-[#4f656b] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
            }`}
          >
            Activity
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto reditus-scroll min-h-[210px] pr-0.5">
        {tab === 'actions' ? (
          actionCount === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-10 text-center gap-2">
              <div className="w-10 h-10 rounded-full bg-[#E6F4F2] dark:bg-[#0F3130] flex items-center justify-center text-[#0F766E] dark:text-[#45D1C2]">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <p className="text-[13.5px] font-semibold text-[#111e22] dark:text-white">
                All caught up
              </p>
              <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">
                No overdue invoices, pending approvals, or payouts due.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {/* Overdue / partial invoices */}
              {overdueOrOpenInvoices.map(({ inv, remaining }) => (
                <div
                  key={`inv-${inv.id}`}
                  className="py-3 flex items-center justify-between gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate('Invoices')}
                    className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                  >
                    <span className="w-9 h-9 rounded-full bg-[#FEF2F0] dark:bg-[rgba(200,62,43,0.22)] text-[#C83E2B] dark:text-[#F88373] border border-[#F3CBC1] dark:border-[#C83E2B]/30 flex items-center justify-center shrink-0">
                      <AlertCircle className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold text-[#171B1E] dark:text-[#EEF3F5] truncate group-hover:text-[#0F766E] dark:group-hover:text-[#45D1C2]">
                        {inv.client}
                      </div>
                      <div className="text-[11.5px] text-[#647178] dark:text-[#93A6B0] font-mono-num truncate">
                        {inv.number} · {inv.status} · {formatCurrency(remaining, 0)}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onMarkInvoicePaid(inv, remaining)}
                    className="h-7 px-3 rounded-full bg-[#E8663A] hover:bg-[#D5582E] text-white text-[11.5px] font-medium shadow-[0_6px_14px_-4px_rgba(232,102,58,0.45)] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    Mark Paid
                  </button>
                </div>
              ))}

              {/* Pending expense / reimbursement approvals */}
              {pendingExpenses.map((ex) => (
                <div
                  key={`exp-${ex.id}`}
                  className="py-3 flex items-center justify-between gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate('Expenses')}
                    className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                  >
                    <span className="w-9 h-9 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] text-[#0F766E] dark:text-[#45D1C2] flex items-center justify-center shrink-0">
                      <Receipt className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold text-[#111e22] dark:text-white truncate group-hover:text-[#0F766E] dark:group-hover:text-[#45D1C2]">
                        {ex.vendor}
                      </div>
                      <div className="text-[11.5px] text-[#667b81] dark:text-[#9ab0b5] tabular-nums truncate">
                        {ex.category} · {formatCurrency(ex.amount, 0)}
                      </div>
                    </div>
                  </button>
                  <div className="inline-flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      title="Approve expense"
                      aria-label={`Approve ${ex.vendor}`}
                      onClick={() => onUpdateExpenseStatus(ex.id, 'Approved')}
                      className="w-7 h-7 rounded-full bg-[#E6F4F2] dark:bg-[rgba(15,118,110,0.24)] text-[#0F766E] dark:text-[#45D1C2] hover:opacity-85 flex items-center justify-center cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Reject expense"
                      aria-label={`Reject ${ex.vendor}`}
                      onClick={() => onUpdateExpenseStatus(ex.id, 'Rejected')}
                      className="w-7 h-7 rounded-full border border-[#C83E2B]/25 bg-[#FEF2F0]/90 dark:bg-[rgba(200,62,43,0.22)] text-[#C83E2B] dark:text-[#F88373] hover:bg-[#FEF2F0] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {/* Pending partner payouts summary */}
              {pendingPayoutCount > 0 && (
                <div className="py-3 flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-[#E6F4F2] dark:bg-[#0F3130] text-[#0F766E] dark:text-[#45D1C2] flex items-center justify-center shrink-0">
                      <UsersRound className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold text-[#111e22] dark:text-white truncate">
                        Founder settlements due
                      </div>
                      <div className="text-[11.5px] text-[#667b81] dark:text-[#9ab0b5] tabular-nums truncate">
                        {pendingPayoutCount} founders · {formatCurrency(pendingPayoutTotal, 0)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('Partners')}
                    className="h-7 px-2.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.09] hover:bg-black/[0.09] text-[#111e22] dark:text-white text-[11.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Review
                  </button>
                </div>
              )}
            </div>
          )
        ) : (
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
            {liveActivity.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.target)}
                className="w-full py-2.5 px-1.5 flex items-center justify-between gap-2.5 text-left rounded-xl hover:bg-white/45 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      item.kind === 'invoice'
                        ? 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]'
                        : item.isIncoming
                          ? 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]'
                          : 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]'
                    }`}
                  >
                    {item.kind === 'invoice' ? (
                      <FileText className="w-4 h-4" />
                    ) : item.isIncoming ? (
                      <ArrowUpRight className="w-4 h-4" />
                    ) : (
                      <ArrowDownLeft className="w-4 h-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-[#111e22] dark:text-white truncate">
                      {item.title}
                    </div>
                    <div className="text-[11.5px] text-[#667b81] dark:text-[#9ab0b5] tabular-nums truncate">
                      {item.subtitle} · {item.date}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[13px] font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                    item.kind === 'invoice'
                      ? 'text-[#111e22] dark:text-white'
                      : item.isIncoming
                        ? 'text-[#0F766E] dark:text-[#45D1C2]'
                        : 'text-[#B45309] dark:text-[#F6B95E]'
                  }`}
                >
                  {item.kind === 'invoice'
                    ? formatCurrency(item.amount, 0)
                    : item.isIncoming
                      ? `+${formatCurrency(item.amount, 0)}`
                      : `-${formatCurrency(item.amount, 0)}`}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
