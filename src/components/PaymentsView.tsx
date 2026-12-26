import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  RotateCcw,
  CalendarClock,
  CheckCircle2,
  Landmark,
  Smartphone,
  CreditCard,
  Banknote,
  X,
} from 'lucide-react';
import {
  INITIAL_PAYMENTS,
  INITIAL_REFUNDS,
  INITIAL_SCHEDULED_PAYMENTS,
  METHOD_BADGE_STYLES,
  PaymentDirection,
  PaymentMethod,
  PaymentRecord,
  RECEIVABLE_AGING_BUCKETS,
  RECONCILIATION_STYLES,
  REFUND_STATUS_STYLES,
  ReconciliationStatus,
  RefundRecord,
  RefundStatus,
  ScheduledPayment,
  TOTAL_BILLED_FOR_COLLECTION,
  generatePaymentReference,
} from '../data/paymentsData';
import { formatCurrency } from '../data/financeData';
import { RecordPaymentModal } from './payments/RecordPaymentModal';

type PaymentsTab = 'history' | 'scheduled' | 'aging' | 'refunds';

const SUB_TABS: { id: PaymentsTab; label: string }[] = [
  { id: 'history', label: 'Payment History' },
  { id: 'scheduled', label: 'Scheduled Payments' },
  { id: 'aging', label: 'Aging & Collection Rate' },
  { id: 'refunds', label: 'Refund Tracking' },
];

const METHOD_FILTERS: ('All' | PaymentMethod)[] = ['All', 'Bank Transfer', 'UPI', 'Card', 'Cash'];
const RECON_CYCLE: ReconciliationStatus[] = ['Reconciled', 'Pending', 'Unreconciled'];

function MethodIcon({ method }: { method: PaymentMethod }) {
  if (method === 'Bank Transfer') return <Landmark className="w-3.5 h-3.5" />;
  if (method === 'UPI') return <Smartphone className="w-3.5 h-3.5" />;
  if (method === 'Card') return <CreditCard className="w-3.5 h-3.5" />;
  return <Banknote className="w-3.5 h-3.5" />;
}

export const PaymentsView: React.FC = () => {
  const [subTab, setSubTab] = useState<PaymentsTab>('history');
  const [payments, setPayments] = useState<PaymentRecord[]>(INITIAL_PAYMENTS);
  const [scheduled, setScheduled] = useState<ScheduledPayment[]>(INITIAL_SCHEDULED_PAYMENTS);
  const [refunds, setRefunds] = useState<RefundRecord[]>(INITIAL_REFUNDS);

  const [directionFilter, setDirectionFilter] = useState<'All' | PaymentDirection>('All');
  const [methodFilter, setMethodFilter] = useState<'All' | PaymentMethod>('All');
  const [query, setQuery] = useState('');

  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Schedule Payment form state
  const [schParty, setSchParty] = useState('');
  const [schDirection, setSchDirection] = useState<PaymentDirection>('Outgoing');
  const [schMethod, setSchMethod] = useState<PaymentMethod>('Bank Transfer');
  const [schDue, setSchDue] = useState('2027-01-10');
  const [schAmount, setSchAmount] = useState('');
  const [schCategory, setSchCategory] = useState('Vendor payout');

  // Refund form state
  const [rfPaymentRef, setRfPaymentRef] = useState(INITIAL_PAYMENTS[0].reference);
  const [rfAmount, setRfAmount] = useState('');
  const [rfReason, setRfReason] = useState('');

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const metrics = useMemo(() => {
    let incoming = 0;
    let incomingCount = 0;
    let outgoing = 0;
    let outgoingCount = 0;
    let reconciledCount = 0;
    let unreconciledVolume = 0;

    for (const p of payments) {
      if (p.direction === 'Incoming') {
        incoming += p.amount;
        incomingCount += 1;
      } else {
        outgoing += p.amount;
        outgoingCount += 1;
      }
      if (p.reconciliation === 'Reconciled') reconciledCount += 1;
      else unreconciledVolume += p.amount;
    }

    const collectionRate = Math.min(
      100,
      Math.round((incoming / TOTAL_BILLED_FOR_COLLECTION) * 1000) / 10
    );

    const methodTotals: Record<PaymentMethod, number> = {
      'Bank Transfer': 0,
      UPI: 0,
      Card: 0,
      Cash: 0,
    };
    for (const p of payments) {
      methodTotals[p.method] += p.amount;
    }

    return {
      incoming,
      incomingCount,
      outgoing,
      outgoingCount,
      reconciledCount,
      unreconciledVolume,
      collectionRate,
      methodTotals,
    };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    const q = query.trim().toLowerCase();
    return payments.filter((p) => {
      if (directionFilter !== 'All' && p.direction !== directionFilter) return false;
      if (methodFilter !== 'All' && p.method !== methodFilter) return false;
      if (!q) return true;
      return (
        p.counterparty.toLowerCase().includes(q) ||
        p.reference.toLowerCase().includes(q) ||
        (p.invoiceRef && p.invoiceRef.toLowerCase().includes(q)) ||
        p.notes.toLowerCase().includes(q)
      );
    });
  }, [payments, directionFilter, methodFilter, query]);

  const handleSavePayment = (record: PaymentRecord) => {
    setPayments((prev) => [record, ...prev]);
    setRecordModalOpen(false);
    showNotice(
      `Recorded ${record.direction.toLowerCase()} payment of ${formatCurrency(record.amount, 0)} (${record.method}).`
    );
  };

  const handleChangeReconciliation = (id: string, next: ReconciliationStatus) => {
    setPayments((prev) =>
      prev.map((p) => (p.id === id ? { ...p, reconciliation: next } : p))
    );
  };

  const handleExecuteScheduled = (item: ScheduledPayment) => {
    const newRec: PaymentRecord = {
      id: `pay-sch-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      direction: item.direction,
      counterparty: item.counterparty,
      method: item.method,
      reference: generatePaymentReference(item.method),
      invoiceRef: item.invoiceRef,
      amount: item.amount,
      reconciliation: 'Pending',
      notes: `Executed from scheduled ${item.category.toLowerCase()}.`,
    };
    setPayments((prev) => [newRec, ...prev]);
    setScheduled((prev) =>
      prev.map((s) => (s.id === item.id ? { ...s, status: 'Paid' } : s))
    );
    showNotice(`Recorded ${formatCurrency(item.amount, 0)} for ${item.counterparty}.`);
  };

  const handleAddScheduled = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(schAmount) || 0);
    if (!schParty.trim() || amt <= 0) return;
    const item: ScheduledPayment = {
      id: `sch-${Date.now()}`,
      dueDate: schDue,
      direction: schDirection,
      counterparty: schParty.trim(),
      method: schMethod,
      category: schCategory.trim() || 'Scheduled',
      amount: amt,
      status: 'Scheduled',
    };
    setScheduled((prev) => [item, ...prev]);
    setSchParty('');
    setSchAmount('');
    showNotice(`Scheduled ${schDirection.toLowerCase()} payment to ${item.counterparty}.`);
  };

  const incomingPayments = useMemo(
    () => payments.filter((p) => p.direction === 'Incoming'),
    [payments]
  );

  const handleLogRefund = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(rfAmount) || 0);
    if (!amt || !rfReason.trim()) return;
    const source = incomingPayments.find((p) => p.reference === rfPaymentRef) || incomingPayments[0];
    if (!source) return;
    const nextIdx = 11 + refunds.length;
    const entry: RefundRecord = {
      id: `ref-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      refundRef: `RFD-2026-${nextIdx}`,
      paymentRef: source.reference,
      invoiceRef: source.invoiceRef || '—',
      client: source.counterparty,
      method: source.method,
      amount: amt,
      reason: rfReason.trim(),
      status: 'Requested',
    };
    setRefunds((prev) => [entry, ...prev]);
    setRfAmount('');
    setRfReason('');
    showNotice(`Logged refund ${entry.refundRef} for ${entry.client}.`);
  };

  const handleAdvanceRefundStatus = (id: string, current: RefundStatus) => {
    const next: RefundStatus = current === 'Requested' ? 'Processing' : 'Processed';
    setRefunds((prev) => prev.map((r) => (r.id === id ? { ...r, status: next } : r)));
  };

  const totalAgingAmount = RECEIVABLE_AGING_BUCKETS.reduce((s, b) => s + b.amount, 0);
  const totalMethodVolume = Object.values(metrics.methodTotals).reduce((s, v) => s + v, 0) || 1;
  const totalRefunded = refunds.reduce((s, r) => s + r.amount, 0);

  return (
    <div className="flex flex-col gap-5">
      {/* Inline Notice */}
      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-[#0F766E] text-white text-[13px] font-medium shadow-md"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="opacity-80 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top 4-Metric Payments KPI Strip */}
      <section className="glass-surface rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[112px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
              Incoming payments
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]">
              <ArrowDownLeft className="w-3 h-3" />
              {metrics.incomingCount}
            </span>
          </div>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#0F766E] dark:text-[#45D1C2] tabular-nums mt-2">
            {formatCurrency(metrics.incoming, 0)}
          </span>
        </div>

        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[112px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
              Outgoing payments
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]">
              <ArrowUpRight className="w-3 h-3" />
              {metrics.outgoingCount}
            </span>
          </div>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#111e22] dark:text-white tabular-nums mt-2">
            {formatCurrency(metrics.outgoing, 0)}
          </span>
        </div>

        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[112px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
              Collection rate
            </span>
            <span className="text-[11px] font-semibold text-[#0F766E] dark:text-[#7ccfd5] tabular-nums">
              of {formatCurrency(TOTAL_BILLED_FOR_COLLECTION, 0)}
            </span>
          </div>
          <div className="mt-2">
            <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#0F766E] dark:text-[#7ccfd5] tabular-nums">
              {metrics.collectionRate.toFixed(1)}%
            </span>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-black/[0.06] dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0F766E] dark:bg-[#45D1C2]"
                style={{ width: `${metrics.collectionRate}%` }}
              />
            </div>
          </div>
        </div>

        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[112px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
              Bank reconciliation
            </span>
            <span className="text-[11px] font-semibold text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
              {metrics.reconciledCount} / {payments.length} matched
            </span>
          </div>
          <div className="mt-2">
            <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#111e22] dark:text-white tabular-nums">
              {formatCurrency(metrics.unreconciledVolume, 0)}
            </span>
            <span className="block text-[11px] text-[#6d8288] dark:text-[#8ea5aa]">
              pending / unmatched volume
            </span>
          </div>
        </div>
      </section>

      {/* Main Payments Workspace */}
      <section className="glass-surface rounded-[24px] p-5 lg:p-6 flex flex-col gap-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
          <div className="overflow-x-auto reditus-scroll">
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-black/[0.04] dark:bg-white/[0.06]">
              {SUB_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    subTab === t.id
                      ? 'bg-[#0F766E] text-white shadow-sm'
                      : 'text-[#42585e] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRecordModalOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0c605a] text-white text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Record Payment
          </button>
        </div>

        {/* Sub-tab 1: Payment History */}
        {subTab === 'history' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                {(['All', 'Incoming', 'Outgoing'] as const).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => setDirectionFilter(dir)}
                    className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                      directionFilter === dir
                        ? 'bg-[#171B1E] text-white dark:bg-white dark:text-[#111e22]'
                        : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#42585e] dark:text-[#b4c6ca] hover:bg-black/[0.08]'
                    }`}
                  >
                    {dir}
                  </button>
                ))}
                <span className="h-4 w-px bg-black/10 dark:bg-white/15 mx-0.5 hidden sm:inline-block" />
                {METHOD_FILTERS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethodFilter(m)}
                    className={`px-2.5 py-1 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                      methodFilter === m
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-white/60 dark:bg-white/[0.05] text-[#42585e] dark:text-[#b4c6ca] hover:bg-white dark:hover:bg-white/10'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-64 shrink-0">
                <Search className="w-4 h-4 text-[#63787e] dark:text-[#9ab0b5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search party, UTR, invoice..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-white/80 dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/10 text-[13px] text-[#111e22] dark:text-white placeholder:text-[#7a8f95] focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                />
              </div>
            </div>

            <div className="glass-subcard rounded-[20px] p-5 overflow-x-auto reditus-scroll">
              <table className="w-full text-left border-collapse min-w-[860px]">
                <thead>
                  <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Counterparty</th>
                    <th className="pb-3 font-medium">Method</th>
                    <th className="pb-3 font-medium">Reference</th>
                    <th className="pb-3 font-medium">Invoice Link</th>
                    <th className="pb-3 font-medium text-right">Amount</th>
                    <th className="pb-3 font-medium text-right">Reconciliation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
                  {filteredPayments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-[#5e7379] dark:text-[#9cb2b7]"
                      >
                        No payment records match your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((p) => (
                      <tr
                        key={p.id}
                        className="hover:bg-white/35 dark:hover:bg-white/[0.04] transition-colors"
                      >
                        <td className="py-3.5 pr-3 tabular-nums text-[#52686e] dark:text-[#b4c6ca] whitespace-nowrap">
                          {p.date}
                        </td>
                        <td className="py-3.5 pr-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                                p.direction === 'Incoming'
                                  ? 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]'
                                  : 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]'
                              }`}
                            >
                              {p.direction === 'Incoming' ? (
                                <ArrowDownLeft className="w-3.5 h-3.5" />
                              ) : (
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="font-semibold text-[#111e22] dark:text-white truncate">
                                {p.counterparty}
                              </div>
                              <div className="text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7] truncate max-w-[240px]">
                                {p.notes}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 pr-3">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap ${METHOD_BADGE_STYLES[p.method]}`}
                          >
                            <MethodIcon method={p.method} />
                            {p.method}
                          </span>
                        </td>
                        <td className="py-3.5 pr-3 font-mono text-[12px] tabular-nums text-[#42585e] dark:text-[#cbdadd] whitespace-nowrap">
                          {p.reference}
                        </td>
                        <td className="py-3.5 pr-3 whitespace-nowrap">
                          {p.invoiceRef ? (
                            <div className="inline-flex items-center gap-1.5">
                              <span className="font-semibold text-[#0F766E] dark:text-[#7ccfd5] tabular-nums">
                                {p.invoiceRef}
                              </span>
                              {p.isPartial && (
                                <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]">
                                  Partial
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-[#889ca1]">—</span>
                          )}
                        </td>
                        <td
                          className={`py-3.5 px-3 text-right tabular-nums font-semibold whitespace-nowrap ${
                            p.direction === 'Incoming'
                              ? 'text-[#0F766E] dark:text-[#45D1C2]'
                              : 'text-[#111e22] dark:text-white'
                          }`}
                        >
                          {p.direction === 'Incoming'
                            ? `+ ${formatCurrency(p.amount, 0)}`
                            : `- ${formatCurrency(p.amount, 0)}`}
                        </td>
                        <td className="py-3.5 text-right">
                          <select
                            value={p.reconciliation}
                            aria-label={`Reconciliation status for ${p.reference}`}
                            onChange={(e) =>
                              handleChangeReconciliation(p.id, e.target.value as ReconciliationStatus)
                            }
                            className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F766E] ${RECONCILIATION_STYLES[p.reconciliation]}`}
                          >
                            {RECON_CYCLE.map((r) => (
                              <option
                                key={r}
                                value={r}
                                className="bg-white text-[#171B1E] dark:bg-[#1a2428] dark:text-white"
                              >
                                {r}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Sub-tab 2: Scheduled Payments */}
        {subTab === 'scheduled' && (
          <div className="flex flex-col gap-4">
            <div className="glass-subcard rounded-[20px] p-5 overflow-x-auto reditus-scroll">
              <div className="flex items-center gap-2 mb-3">
                <CalendarClock className="w-4 h-4 text-[#0F766E] dark:text-[#7ccfd5]" />
                <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                  Upcoming scheduled payments
                </h3>
              </div>
              <table className="w-full text-left border-collapse min-w-[740px]">
                <thead>
                  <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
                    <th className="pb-3 font-medium">Due Date</th>
                    <th className="pb-3 font-medium">Counterparty & Category</th>
                    <th className="pb-3 font-medium">Method</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium text-right">Amount</th>
                    <th className="pb-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
                  {scheduled.map((item) => (
                    <tr key={item.id} className="hover:bg-white/35 dark:hover:bg-white/[0.04]">
                      <td className="py-3.5 pr-3 tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                        {item.dueDate}
                      </td>
                      <td className="py-3.5 pr-3">
                        <div className="font-semibold text-[#111e22] dark:text-white">
                          {item.counterparty}
                        </div>
                        <div className="text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                          {item.direction} · {item.category}
                          {item.invoiceRef ? ` · ${item.invoiceRef}` : ''}
                        </div>
                      </td>
                      <td className="py-3.5 pr-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${METHOD_BADGE_STYLES[item.method]}`}
                        >
                          <MethodIcon method={item.method} />
                          {item.method}
                        </span>
                      </td>
                      <td className="py-3.5 pr-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${
                            item.status === 'Paid'
                              ? RECONCILIATION_STYLES.Reconciled
                              : item.status === 'Auto-pay'
                                ? RECONCILIATION_STYLES.Pending
                                : 'bg-[#eceeef] text-[#272c30] dark:bg-[#1e2022] dark:text-[#eef0f2]'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td
                        className={`py-3.5 px-3 text-right tabular-nums font-semibold ${
                          item.direction === 'Incoming'
                            ? 'text-[#0F766E] dark:text-[#45D1C2]'
                            : 'text-[#111e22] dark:text-white'
                        }`}
                      >
                        {item.direction === 'Incoming'
                          ? `+ ${formatCurrency(item.amount, 0)}`
                          : `- ${formatCurrency(item.amount, 0)}`}
                      </td>
                      <td className="py-3.5 text-right">
                        {item.status === 'Paid' ? (
                          <span className="text-[12px] font-medium text-[#0F766E] dark:text-[#45D1C2]">
                            Completed
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleExecuteScheduled(item)}
                            className="h-8 px-3 rounded-lg bg-[#0F766E] hover:bg-[#0c605a] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                          >
                            Record Now
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <form
              onSubmit={handleAddScheduled}
              className="glass-subcard rounded-[20px] p-5 flex flex-col gap-3"
            >
              <h4 className="text-[14.5px] font-semibold text-[#111e22] dark:text-white">
                Schedule a payment
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
                <input
                  type="text"
                  required
                  value={schParty}
                  onChange={(e) => setSchParty(e.target.value)}
                  placeholder="Party / Vendor"
                  className="h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white lg:col-span-2"
                />
                <select
                  value={schDirection}
                  aria-label="Scheduled payment direction"
                  onChange={(e) => setSchDirection(e.target.value as PaymentDirection)}
                  className="h-9 px-2.5 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[12.5px] text-[#111e22] dark:text-white"
                >
                  <option value="Outgoing" className="bg-white text-[#171B1E] dark:bg-[#1a2428] dark:text-white">Outgoing</option>
                  <option value="Incoming" className="bg-white text-[#171B1E] dark:bg-[#1a2428] dark:text-white">Incoming</option>
                </select>
                <select
                  value={schMethod}
                  aria-label="Scheduled payment method"
                  onChange={(e) => setSchMethod(e.target.value as PaymentMethod)}
                  className="h-9 px-2.5 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[12.5px] text-[#111e22] dark:text-white"
                >
                  <option value="Bank Transfer" className="bg-white text-[#171B1E] dark:bg-[#1a2428] dark:text-white">Bank Transfer</option>
                  <option value="UPI" className="bg-white text-[#171B1E] dark:bg-[#1a2428] dark:text-white">UPI</option>
                  <option value="Card" className="bg-white text-[#171B1E] dark:bg-[#1a2428] dark:text-white">Card</option>
                  <option value="Cash" className="bg-white text-[#171B1E] dark:bg-[#1a2428] dark:text-white">Cash</option>
                </select>
                <input
                  type="date"
                  value={schDue}
                  onChange={(e) => setSchDue(e.target.value)}
                  className="h-9 px-2.5 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[12.5px] text-[#111e22] dark:text-white"
                />
                <input
                  type="number"
                  min={1}
                  required
                  value={schAmount}
                  onChange={(e) => setSchAmount(e.target.value)}
                  placeholder="Amount (₹)"
                  className="h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={schCategory}
                  onChange={(e) => setSchCategory(e.target.value)}
                  placeholder="Category or note"
                  className="flex-1 h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
                />
                <button
                  type="submit"
                  className="h-9 px-5 rounded-xl bg-[#0F766E] hover:bg-[#0c605a] text-white text-[13px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  Add Schedule
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Sub-tab 3: Receivable Aging & Collection Rate */}
        {subTab === 'aging' && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
            <div className="lg:col-span-3 glass-subcard rounded-[20px] p-5 flex flex-col gap-4">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                    Receivable aging report
                  </h3>
                  <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                    Unpaid client balances grouped by overdue window.
                  </p>
                </div>
                <span className="text-[15px] font-semibold tabular-nums text-[#0F766E] dark:text-[#7ccfd5]">
                  {formatCurrency(totalAgingAmount, 0)}
                </span>
              </div>

              <div className="flex flex-col gap-4 pt-1">
                {RECEIVABLE_AGING_BUCKETS.map((b) => {
                  const pct = totalAgingAmount > 0 ? (b.amount / totalAgingAmount) * 100 : 0;
                  return (
                    <div key={b.id} className="flex flex-col gap-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-[13px]">
                        <div>
                          <span className="font-semibold text-[#111e22] dark:text-white">
                            {b.bucket}
                          </span>
                          <span className="text-[11.5px] text-[#6d8288] dark:text-[#8ea5aa] ml-2">
                            {b.invoices} inv · {b.sublabel}
                          </span>
                        </div>
                        <span className="font-semibold tabular-nums text-[#111e22] dark:text-white">
                          {formatCurrency(b.amount, 0)}{' '}
                          <span className="text-[11.5px] font-normal text-[#6d8288]">
                            ({pct.toFixed(0)}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-black/[0.05] dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${Math.max(4, pct)}%`, backgroundColor: b.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-4">
              <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-3">
                <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
                  Payment collection rate
                </span>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[34px] font-semibold tracking-[-0.03em] text-[#0F766E] dark:text-[#7ccfd5] tabular-nums leading-none">
                    {metrics.collectionRate.toFixed(1)}%
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]">
                    +4.2% vs last month
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-black/[0.06] dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0F766E] dark:bg-[#45D1C2]"
                    style={{ width: `${metrics.collectionRate}%` }}
                  />
                </div>
                <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
                  {formatCurrency(metrics.incoming, 0)} collected out of{' '}
                  {formatCurrency(TOTAL_BILLED_FOR_COLLECTION, 0)} billed this cycle.
                </p>
              </div>

              <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-3">
                <h4 className="text-[14.5px] font-semibold text-[#111e22] dark:text-white">
                  Volume by payment method
                </h4>
                <div className="flex flex-col gap-2.5">
                  {(['Bank Transfer', 'UPI', 'Card', 'Cash'] as PaymentMethod[]).map((m) => {
                    const amt = metrics.methodTotals[m];
                    const share = (amt / totalMethodVolume) * 100;
                    return (
                      <div key={m} className="flex items-center justify-between gap-2 text-[12.5px]">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${METHOD_BADGE_STYLES[m]}`}
                        >
                          <MethodIcon method={m} />
                          {m}
                        </span>
                        <span className="tabular-nums font-semibold text-[#111e22] dark:text-white">
                          {formatCurrency(amt, 0)}{' '}
                          <span className="text-[#6d8288] font-normal">({share.toFixed(0)}%)</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Sub-tab 4: Refund Tracking */}
        {subTab === 'refunds' && (
          <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
            <div className="xl:col-span-3 glass-subcard rounded-[20px] p-5 overflow-x-auto reditus-scroll">
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-[#0F766E] dark:text-[#7ccfd5]" />
                  <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                    Refund log
                  </h3>
                </div>
                <span className="text-[13px] font-semibold tabular-nums text-[#B45309] dark:text-[#F6B95E]">
                  Total: {formatCurrency(totalRefunded, 0)}
                </span>
              </div>

              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
                    <th className="pb-2.5 font-medium">Refund</th>
                    <th className="pb-2.5 font-medium">Client & Reason</th>
                    <th className="pb-2.5 font-medium">Linked Payment</th>
                    <th className="pb-2.5 font-medium text-right">Amount</th>
                    <th className="pb-2.5 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
                  {refunds.map((rf) => (
                    <tr key={rf.id}>
                      <td className="py-3 pr-3 tabular-nums">
                        <div className="font-semibold text-[#0F766E] dark:text-[#7ccfd5]">
                          {rf.refundRef}
                        </div>
                        <div className="text-[11px] text-[#6d8288] dark:text-[#8ea5aa]">
                          {rf.date}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-medium text-[#111e22] dark:text-white">
                          {rf.client}
                        </div>
                        <div className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">
                          {rf.reason}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-mono text-[11.5px] tabular-nums text-[#42585e] dark:text-[#cbdadd]">
                          {rf.paymentRef}
                        </div>
                        <div className="text-[11px] text-[#6d8288]">{rf.invoiceRef}</div>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-semibold text-[#B45309] dark:text-[#F6B95E]">
                        - {formatCurrency(rf.amount, 0)}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${REFUND_STATUS_STYLES[rf.status]}`}
                          >
                            {rf.status}
                          </span>
                          {rf.status !== 'Processed' && (
                            <button
                              type="button"
                              onClick={() => handleAdvanceRefundStatus(rf.id, rf.status)}
                              className="px-2 py-0.5 rounded-lg bg-[#0F766E] text-white text-[11px] font-semibold cursor-pointer"
                            >
                              {rf.status === 'Requested' ? 'Process' : 'Complete'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <form
              onSubmit={handleLogRefund}
              className="xl:col-span-2 glass-subcard rounded-[20px] p-5 flex flex-col gap-3 h-fit"
            >
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                Log a refund
              </h3>
              <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7] -mt-1">
                Link refunds directly to an incoming payment reference.
              </p>
              <div>
                <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                  Original Payment
                </label>
                <select
                  value={rfPaymentRef}
                  onChange={(e) => setRfPaymentRef(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[12.5px] text-[#111e22] dark:text-white"
                >
                  {incomingPayments.map((p) => (
                    <option
                      key={p.id}
                      value={p.reference}
                      className="bg-white text-[#171B1E] dark:bg-[#1a2428] dark:text-white"
                    >
                      {p.counterparty} · {formatCurrency(p.amount, 0)} ({p.reference.slice(0, 12)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                  Refund Amount (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={rfAmount}
                  onChange={(e) => setRfAmount(e.target.value)}
                  placeholder="0"
                  className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                  Reason
                </label>
                <input
                  type="text"
                  required
                  value={rfReason}
                  onChange={(e) => setRfReason(e.target.value)}
                  placeholder="Duplicate charge, SLA adjustment..."
                  className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="h-9 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0c605a] text-white text-[13px] font-semibold cursor-pointer"
              >
                Submit Refund
              </button>
            </form>
          </div>
        )}
      </section>

      {recordModalOpen && (
        <RecordPaymentModal
          onSave={handleSavePayment}
          onClose={() => setRecordModalOpen(false)}
        />
      )}
    </div>
  );
};
