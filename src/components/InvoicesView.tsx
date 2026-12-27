import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Copy,
  Pencil,
  FileText,
  IndianRupee,
  Pause,
  Play,
  BellRing,
  CheckCircle2,
  Download,
  Paperclip,
  X,
} from 'lucide-react';
import {
  BillingInvoice,
  INITIAL_BILLING_INVOICES,
  INITIAL_REMINDER_RULES,
  INITIAL_RETAINERS,
  InvoiceStatus,
  PAYMENT_TERMS_DAYS,
  RecurringRetainer,
  ReminderRule,
  STATUS_PILL_STYLES,
  addDaysToIso,
  computeInvoiceTotals,
} from '../data/billingData';
import { formatCurrency } from '../data/financeData';
import { InvoiceEditorModal } from './billing/InvoiceEditorModal';
import { InvoicePdfModal } from './billing/InvoicePdfModal';
import { PaymentsView } from './PaymentsView';
import { PaymentRecord, ReconciliationStatus } from '../data/paymentsData';
import { ThemedSelect } from './ThemedSelect';
import { loadLocalState, saveLocalSlice } from '../lib/localStore';

const STATUS_DOT: Record<InvoiceStatus, string> = {
  Sent: '#2A9D8F',
  Paid: '#0F766E',
  'Partially paid': '#D97706',
  Overdue: '#C83E2B',
  Draft: '#6B7280',
};

type BillingTab = 'register' | 'payments' | 'retainers' | 'reminders';

const SUB_TABS: { id: BillingTab; label: string }[] = [
  { id: 'register', label: 'Invoice Register' },
  { id: 'payments', label: 'Payments' },
  { id: 'retainers', label: 'Recurring Retainers' },
  { id: 'reminders', label: 'Reminders' },
];

const ALL_STATUSES: InvoiceStatus[] = ['Draft', 'Sent', 'Partially paid', 'Paid', 'Overdue'];

function nextInvoiceNumber(invoices: BillingInvoice[]): string {
  const maxNum = invoices.reduce((max, inv) => {
    const match = inv.number.match(/(\d+)$/);
    const n = match ? Number(match[1]) : 2040;
    return Math.max(max, n);
  }, 2049);
  return `INV-${maxNum + 1}`;
}

interface InvoicesViewProps {
  invoices?: BillingInvoice[];
  clientNames?: string[];
  onSaveInvoice?: (inv: BillingInvoice) => void;
  onStatusChange?: (invoiceId: string, nextStatus: InvoiceStatus) => void;
  onRecordInvoicePayment?: (inv: BillingInvoice, amount: number) => void;
  payments?: PaymentRecord[];
  onRecordPayment?: (record: PaymentRecord) => void;
  onUpdateReconciliation?: (id: string, next: ReconciliationStatus) => void;
}

export const InvoicesView: React.FC<InvoicesViewProps> = ({
  invoices: externalInvoices,
  clientNames = [],
  onSaveInvoice,
  onStatusChange,
  onRecordInvoicePayment,
  payments,
  onRecordPayment,
  onUpdateReconciliation,
}) => {
  const [subTab, setSubTab] = useState<BillingTab>('register');
  const [localInvoices, setLocalInvoices] = useState<BillingInvoice[]>(INITIAL_BILLING_INVOICES);
  const invoices = externalInvoices ?? localInvoices;
  const [retainers, setRetainers] = useState<RecurringRetainer[]>(() =>
    loadLocalState('billingRetainers', INITIAL_RETAINERS)
  );
  const [reminders, setReminders] = useState<ReminderRule[]>(() =>
    loadLocalState('billingReminders', INITIAL_REMINDER_RULES)
  );

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | InvoiceStatus>('All');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<BillingInvoice | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<BillingInvoice | null>(null);
  const [paymentModalInv, setPaymentModalInv] = useState<BillingInvoice | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  // Dynamic KPI summary from live invoice register
  const summary = useMemo(() => {
    let totalInvoiced = 0;
    let collected = 0;
    let outstanding = 0;
    let overdue = 0;

    for (const inv of invoices) {
      const { total } = computeInvoiceTotals(inv);
      const balance = Math.max(0, total - inv.paidAmount);
      if (inv.status !== 'Draft') {
        totalInvoiced += total;
      }
      collected += Math.min(inv.paidAmount, total);
      if (inv.status === 'Sent' || inv.status === 'Partially paid' || inv.status === 'Overdue') {
        outstanding += balance;
      }
      if (inv.status === 'Overdue') {
        overdue += balance;
      }
    }

    return { totalInvoiced, collected, outstanding, overdue };
  }, [invoices]);

  const statusCounts = useMemo(() => {
    const counts: Record<InvoiceStatus, number> = {
      Draft: 0,
      Sent: 0,
      'Partially paid': 0,
      Paid: 0,
      Overdue: 0,
    };
    for (const inv of invoices) counts[inv.status] += 1;
    return counts;
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices
      .filter((inv) => {
        if (statusFilter !== 'All' && inv.status !== statusFilter) return false;
        if (!q) return true;
        return (
          inv.number.toLowerCase().includes(q) ||
          inv.client.toLowerCase().includes(q) ||
          inv.clientEmail.toLowerCase().includes(q) ||
          inv.status.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate) || b.number.localeCompare(a.number));
  }, [invoices, query, statusFilter]);

  const handleSaveInvoice = (saved: BillingInvoice) => {
    if (onSaveInvoice) {
      onSaveInvoice(saved);
    } else {
      setLocalInvoices((prev) => {
        const exists = prev.some((i) => i.id === saved.id);
        if (exists) return prev.map((i) => (i.id === saved.id ? saved : i));
        return [saved, ...prev];
      });
    }
    setEditorOpen(false);
    setEditingInvoice(null);
    showNotice(editingInvoice ? `Updated ${saved.number}.` : `Added ${saved.number}.`);
  };

  const handleDuplicate = (inv: BillingInvoice) => {
    const num = nextInvoiceNumber(invoices);
    const today = new Date().toISOString().slice(0, 10);
    const copy: BillingInvoice = {
      ...inv,
      id: `bi-${Date.now()}`,
      number: num,
      issueDate: today,
      dueDate: addDaysToIso(today, PAYMENT_TERMS_DAYS[inv.terms]),
      status: 'Draft',
      paidAmount: 0,
      attachmentName: undefined,
      attachmentUrl: undefined,
      items: inv.items.map((it, idx) => ({ ...it, id: `dup-${Date.now()}-${idx}` })),
    };
    if (onSaveInvoice) {
      onSaveInvoice(copy);
    } else {
      setLocalInvoices((prev) => [copy, ...prev]);
    }
    showNotice(`Duplicated ${inv.number} as ${num} (Draft).`);
  };

  const handleInlineStatusChange = (inv: BillingInvoice, nextStatus: InvoiceStatus) => {
    if (onStatusChange) {
      onStatusChange(inv.id, nextStatus);
      return;
    }
    const { total } = computeInvoiceTotals(inv);
    setLocalInvoices((prev) =>
      prev.map((row) => {
        if (row.id !== inv.id) return row;
        let nextPaid = row.paidAmount;
        if (nextStatus === 'Paid') nextPaid = total;
        else if (nextStatus === 'Draft' || nextStatus === 'Sent') nextPaid = 0;
        else if (nextStatus === 'Partially paid' && (nextPaid === 0 || nextPaid >= total)) {
          nextPaid = Math.round(total * 0.5);
        }
        return { ...row, status: nextStatus, paidAmount: nextPaid };
      })
    );
  };

  const openRecordPayment = (inv: BillingInvoice) => {
    const { total } = computeInvoiceTotals(inv);
    const balance = Math.max(0, total - inv.paidAmount);
    setPaymentModalInv(inv);
    setPaymentAmount(String(balance));
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalInv) return;
    const amt = Math.max(0, Number(paymentAmount) || 0);
    if (amt <= 0) return;

    const { total } = computeInvoiceTotals(paymentModalInv);
    const nextPaid = Math.min(total, paymentModalInv.paidAmount + amt);
    const nextStatus: InvoiceStatus = nextPaid >= total ? 'Paid' : 'Partially paid';

    if (onRecordInvoicePayment) {
      onRecordInvoicePayment(paymentModalInv, amt);
    } else {
      setLocalInvoices((prev) =>
        prev.map((row) =>
          row.id === paymentModalInv.id
            ? { ...row, paidAmount: nextPaid, status: nextStatus }
            : row
        )
      );
    }
    showNotice(
      `Recorded ${formatCurrency(amt, 0)} on ${paymentModalInv.number} (${nextStatus}).`
    );
    setPaymentModalInv(null);
    setPaymentAmount('');
  };

  const handleToggleRetainer = (id: string) => {
    setRetainers((prev) => {
      const next = prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r));
      saveLocalSlice('billingRetainers', next);
      return next;
    });
  };

  const handleGenerateRetainerInvoice = (ret: RecurringRetainer) => {
    const num = nextInvoiceNumber(invoices);
    const today = new Date().toISOString().slice(0, 10);
    const inv: BillingInvoice = {
      id: `bi-ret-${Date.now()}`,
      number: num,
      client: ret.client,
      clientEmail: ret.clientEmail,
      clientGstin: '',
      issueDate: today,
      dueDate: addDaysToIso(today, PAYMENT_TERMS_DAYS['Net 15']),
      terms: 'Net 15',
      status: 'Sent',
      discountPct: 0,
      taxPct: ret.taxPct,
      paidAmount: 0,
      notes: `${ret.cadence} retainer invoice generated automatically.`,
      items: [{ id: `rtl-${Date.now()}`, description: ret.description, qty: 1, rate: ret.amount }],
    };
    if (onSaveInvoice) {
      onSaveInvoice(inv);
    } else {
      setLocalInvoices((prev) => [inv, ...prev]);
    }
    showNotice(`Generated ${num} for ${ret.client} (Sent).`);
  };

  const handleToggleReminder = (id: string) => {
    setReminders((prev) => {
      const next = prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
      saveLocalSlice('billingReminders', next);
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Live Feedback Notice */}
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

      {/* Top 4-Metric Billing KPI Strip (hidden on Payments tab so Payments shows its own KPI strip) */}
      {subTab !== 'payments' && (
        <section className="glass-panel rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
          <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
            <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
              Total invoiced
            </span>
            <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#111e22] dark:text-white tabular-nums mt-2">
              {formatCurrency(summary.totalInvoiced, 0)}
            </span>
          </div>
          <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
                Collected
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_PILL_STYLES.Paid}`}
              >
                {statusCounts.Paid} Paid
              </span>
            </div>
            <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#0F766E] dark:text-[#45D1C2] tabular-nums mt-2">
              {formatCurrency(summary.collected, 0)}
            </span>
          </div>
          <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
            <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
              Outstanding
            </span>
            <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#0F766E] dark:text-[#7ccfd5] tabular-nums mt-2">
              {formatCurrency(summary.outstanding, 0)}
            </span>
          </div>
          <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
                Overdue
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_PILL_STYLES.Overdue}`}
              >
                {statusCounts.Overdue} Overdue
              </span>
            </div>
            <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#B45309] dark:text-[#F6B95E] tabular-nums mt-2">
              {formatCurrency(summary.overdue, 0)}
            </span>
          </div>
        </section>
      )}

      {/* Embedded Payments View: render tab bar cleanly above so there is zero card-inside-card nesting */}
      {subTab === 'payments' && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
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
          </div>
          <PaymentsView
            payments={payments}
            invoices={invoices}
            onRecordPayment={onRecordPayment}
            onUpdateReconciliation={onUpdateReconciliation}
          />
        </div>
      )}

      {/* Main Billing Workspace */}
      {subTab !== 'payments' && (
      <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col gap-5">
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
            onClick={() => {
              setEditingInvoice(null);
              setEditorOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Invoice
          </button>
        </div>

        {/* Sub-tab 1: Invoice Register */}
        {subTab === 'register' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Status filter chips matching the exact status pill palette */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setStatusFilter('All')}
                  className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${
                    statusFilter === 'All'
                      ? 'bg-[#171B1E] text-white dark:bg-white dark:text-[#111e22]'
                      : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#42585e] dark:text-[#b4c6ca] hover:bg-black/[0.08]'
                  }`}
                >
                  All ({invoices.length})
                </button>
                {ALL_STATUSES.map((st) => {
                  const isActive = statusFilter === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${STATUS_PILL_STYLES[st]} ${
                        isActive ? 'ring-2 ring-[#0F766E]/60 ring-offset-1 ring-offset-transparent' : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      {st} ({statusCounts[st]})
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:w-64 shrink-0">
                <Search className="w-4 h-4 text-[#63787e] dark:text-[#9ab0b5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search invoice or client..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-white/80 dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/10 text-[13px] text-[#111e22] dark:text-white placeholder:text-[#7a8f95] focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                />
              </div>
            </div>

            <div className="glass-inner rounded-[20px] p-5 overflow-x-auto reditus-scroll">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
                    <th className="pb-3 font-medium">Invoice</th>
                    <th className="pb-3 font-medium">Client</th>
                    <th className="pb-3 font-medium">Issue / Due</th>
                    <th className="pb-3 font-medium text-right">Total</th>
                    <th className="pb-3 font-medium text-right">Balance Due</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
                  {filteredInvoices.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-[#5e7379] dark:text-[#9cb2b7]"
                      >
                        <div>No invoices match your filter.</div>
                        <button
                          type="button"
                          onClick={() => {
                            setStatusFilter('All');
                            setQuery('');
                          }}
                          className="mt-2 font-semibold text-[#0F766E] dark:text-[#45D1C2] hover:underline cursor-pointer"
                        >
                          Reset filters
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((inv) => {
                      const { total } = computeInvoiceTotals(inv);
                      const balance = Math.max(0, total - inv.paidAmount);
                      return (
                        <tr
                          key={inv.id}
                          className="hover:bg-white/35 dark:hover:bg-white/[0.04] transition-colors"
                        >
                          <td className="py-3.5 pr-3">
                            <div className="flex items-center gap-1.5 font-semibold text-[#0F766E] dark:text-[#7ccfd5] tabular-nums">
                              {inv.number}
                              {inv.attachmentUrl && (
                                <Paperclip className="w-3 h-3 text-[#2A9D8F]" />
                              )}
                            </div>
                            <div className="text-[11px] text-[#6d8288] dark:text-[#8ea5aa] truncate max-w-[140px]">
                              {inv.attachmentName || (inv.taxPct > 0 ? `GST ${inv.taxPct}%` : 'Quick entry')}
                            </div>
                          </td>
                          <td className="py-3.5 pr-3">
                            <div className="font-semibold text-[#111e22] dark:text-white">
                              {inv.client}
                            </div>
                            <div className="text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                              {inv.clientEmail || '—'}
                            </div>
                          </td>
                          <td className="py-3.5 pr-3 tabular-nums">
                            <div className="text-[#111e22] dark:text-white">{inv.dueDate}</div>
                            <div className="text-[11px] text-[#6d8288] dark:text-[#8ea5aa]">
                              Issued {inv.issueDate} · {inv.terms}
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#111e22] dark:text-white">
                            {formatCurrency(total, 0)}
                          </td>
                          <td className="py-3.5 px-3 text-right tabular-nums">
                            <div
                              className={`font-semibold ${
                                balance === 0
                                  ? 'text-[#0F766E] dark:text-[#45D1C2]'
                                  : inv.status === 'Overdue'
                                    ? 'text-[#B45309] dark:text-[#F6B95E]'
                                    : 'text-[#111e22] dark:text-white'
                              }`}
                            >
                              {formatCurrency(balance, 0)}
                            </div>
                            {inv.paidAmount > 0 && balance > 0 && (
                              <div className="text-[11px] text-[#0F766E] dark:text-[#45D1C2]">
                                Paid {formatCurrency(inv.paidAmount, 0)}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 pr-3">
                            <ThemedSelect<InvoiceStatus>
                              value={inv.status}
                              onChange={(next) => handleInlineStatusChange(inv, next)}
                              ariaLabel={`Change status for ${inv.number}`}
                              variant="pill"
                              menuMinWidth={164}
                              triggerClassName={STATUS_PILL_STYLES[inv.status]}
                              options={ALL_STATUSES.map((s) => ({
                                value: s,
                                label: s,
                                dotColor: STATUS_DOT[s],
                              }))}
                            />
                          </td>
                          <td className="py-3.5 text-right">
                            <div className="inline-flex items-center justify-end gap-1">
                              {balance > 0 && inv.status !== 'Draft' && (
                                <button
                                  type="button"
                                  title="Record payment"
                                  aria-label={`Record payment for ${inv.number}`}
                                  onClick={() => openRecordPayment(inv)}
                                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0F766E] dark:text-[#45D1C2] hover:bg-[#0F766E]/10 cursor-pointer"
                                >
                                  <IndianRupee className="w-4 h-4" />
                                </button>
                              )}
                              {inv.attachmentUrl ? (
                                <a
                                  href={inv.attachmentUrl}
                                  download={inv.attachmentName || `${inv.number}.pdf`}
                                  title={`Download ${inv.attachmentName || 'PDF'}`}
                                  aria-label={`Download PDF for ${inv.number}`}
                                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0F766E] dark:text-[#45D1C2] hover:bg-[#0F766E]/10 cursor-pointer"
                                >
                                  <Download className="w-4 h-4" />
                                </a>
                              ) : (
                                <button
                                  type="button"
                                  title="Preview / Save PDF"
                                  aria-label={`Preview PDF for ${inv.number}`}
                                  onClick={() => setPreviewInvoice(inv)}
                                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0F766E] dark:text-[#7ccfd5] hover:bg-[#0F766E]/10 cursor-pointer"
                                >
                                  <FileText className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                title="Edit invoice"
                                aria-label={`Edit ${inv.number}`}
                                onClick={() => {
                                  setEditingInvoice(inv);
                                  setEditorOpen(true);
                                }}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#42585e] dark:text-[#b4c6ca] hover:bg-black/[0.06] dark:hover:bg-white/10 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Duplicate invoice"
                                aria-label={`Duplicate ${inv.number}`}
                                onClick={() => handleDuplicate(inv)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#42585e] dark:text-[#b4c6ca] hover:bg-black/[0.06] dark:hover:bg-white/10 cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Sub-tab 2: Recurring Retainers */}
        {subTab === 'retainers' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {retainers.map((ret) => {
              const totalWithTax = Math.round(ret.amount * (1 + ret.taxPct / 100));
              return (
                <div
                  key={ret.id}
                  className="glass-inner rounded-[20px] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white">
                          {ret.client}
                        </h3>
                        <span className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">
                          {ret.cadence} · Next run {ret.nextRunDate}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          ret.active ? STATUS_PILL_STYLES.Paid : STATUS_PILL_STYLES.Draft
                        }`}
                      >
                        {ret.active ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-[#42585e] dark:text-[#b4c6ca]">
                      {ret.description}
                    </p>
                    <div className="pt-2 flex items-baseline gap-2">
                      <span className="text-[22px] font-semibold tabular-nums text-[#111e22] dark:text-white">
                        {formatCurrency(totalWithTax, 0)}
                      </span>
                      <span className="text-[11.5px] text-[#6d8288] dark:text-[#8ea5aa]">
                        incl. {ret.taxPct}% GST
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => handleToggleRetainer(ret.id)}
                      className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] text-[12.5px] font-semibold text-[#111e22] dark:text-white cursor-pointer"
                    >
                      {ret.active ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          Resume
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGenerateRetainerInvoice(ret)}
                      className="flex-1 h-9 px-3 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[12.5px] font-medium cursor-pointer"
                    >
                      Generate Invoice
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Sub-tab 3: Automated Invoice Reminders */}
        {subTab === 'reminders' && (
          <div className="glass-inner rounded-[20px] p-5 flex flex-col gap-3 max-w-2xl">
            <div className="flex items-center gap-2 mb-1">
              <BellRing className="w-4 h-4 text-[#0F766E] dark:text-[#7ccfd5]" />
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                Automated invoice reminders
              </h3>
            </div>
            <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7] -mt-1">
              Automatically follow up on sent and overdue invoices.
            </p>
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
              {reminders.map((rule) => (
                <div
                  key={rule.id}
                  className="py-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-[13.5px] font-semibold text-[#111e22] dark:text-white">
                      {rule.label}
                    </div>
                    <div className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">
                      {rule.timing} · {rule.channel}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    aria-label={`Toggle ${rule.label}`}
                    onClick={() => handleToggleReminder(rule.id)}
                    className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                      rule.enabled ? 'bg-[#0F766E]' : 'bg-black/15 dark:bg-white/20'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        rule.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
      )}

      {/* Create / Edit Modal */}
      {editorOpen && (
        <InvoiceEditorModal
          initial={editingInvoice}
          nextNumber={nextInvoiceNumber(invoices)}
          clientNames={clientNames}
          onSave={handleSaveInvoice}
          onClose={() => {
            setEditorOpen(false);
            setEditingInvoice(null);
          }}
        />
      )}

      {/* Branded PDF Preview Modal */}
      {previewInvoice && (
        <InvoicePdfModal
          invoice={previewInvoice}
          onClose={() => setPreviewInvoice(null)}
        />
      )}

      {/* Record Payment Modal */}
      {paymentModalInv && (
        <div
          className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPaymentModalInv(null)}
        >
          <form
            onSubmit={handleConfirmPayment}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] bg-white/95 dark:bg-[#142228]/95 backdrop-blur-xl border border-white dark:border-white/10 shadow-2xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[17px] font-semibold text-[#111e22] dark:text-white">
                  Record payment
                </h3>
                <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                  {paymentModalInv.number} · {paymentModalInv.client}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close payment modal"
                onClick={() => setPaymentModalInv(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#5b7177] hover:bg-black/[0.05] dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                Amount received (₹)
              </label>
              <input
                type="number"
                min={1}
                required
                autoFocus
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[14px] tabular-nums text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPaymentModalInv(null)}
                className="h-9 px-4 rounded-xl bg-black/[0.05] dark:bg-white/10 text-[13px] font-semibold text-[#111e22] dark:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium cursor-pointer"
              >
                Save Payment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
