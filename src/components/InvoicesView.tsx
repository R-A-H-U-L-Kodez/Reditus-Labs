import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Copy,
  Pencil,
  FileText,
  IndianRupee,
  ArrowRight,
  Pause,
  Play,
  BellRing,
  CheckCircle2,
  ReceiptText,
  X,
} from 'lucide-react';
import {
  BillingInvoice,
  CreditNote,
  INITIAL_BILLING_INVOICES,
  INITIAL_CREDIT_NOTES,
  INITIAL_QUOTATIONS,
  INITIAL_REMINDER_RULES,
  INITIAL_RETAINERS,
  InvoiceStatus,
  PAYMENT_TERMS_DAYS,
  QuotationItem,
  RecurringRetainer,
  ReminderRule,
  STATUS_PILL_STYLES,
  addDaysToIso,
  computeInvoiceTotals,
} from '../data/billingData';
import { formatCurrency } from '../data/financeData';
import { InvoiceEditorModal } from './billing/InvoiceEditorModal';
import { InvoicePdfModal } from './billing/InvoicePdfModal';

type BillingTab = 'register' | 'quotations' | 'retainers' | 'credits';

const SUB_TABS: { id: BillingTab; label: string }[] = [
  { id: 'register', label: 'Invoice Register' },
  { id: 'quotations', label: 'Quotations & Estimates' },
  { id: 'retainers', label: 'Recurring Retainers' },
  { id: 'credits', label: 'Credit Notes & Reminders' },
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

export const InvoicesView: React.FC = () => {
  const [subTab, setSubTab] = useState<BillingTab>('register');
  const [invoices, setInvoices] = useState<BillingInvoice[]>(INITIAL_BILLING_INVOICES);
  const [quotations, setQuotations] = useState<QuotationItem[]>(INITIAL_QUOTATIONS);
  const [retainers, setRetainers] = useState<RecurringRetainer[]>(INITIAL_RETAINERS);
  const [creditNotes, setCreditNotes] = useState<CreditNote[]>(INITIAL_CREDIT_NOTES);
  const [reminders, setReminders] = useState<ReminderRule[]>(INITIAL_REMINDER_RULES);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | InvoiceStatus>('All');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<BillingInvoice | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<BillingInvoice | null>(null);
  const [paymentModalInv, setPaymentModalInv] = useState<BillingInvoice | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [notice, setNotice] = useState<string | null>(null);

  // Credit Note form state
  const [cnInvoiceRef, setCnInvoiceRef] = useState(INITIAL_BILLING_INVOICES[0].number);
  const [cnClient, setCnClient] = useState(INITIAL_BILLING_INVOICES[0].client);
  const [cnAmount, setCnAmount] = useState('');
  const [cnReason, setCnReason] = useState('');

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
    return invoices.filter((inv) => {
      if (statusFilter !== 'All' && inv.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.number.toLowerCase().includes(q) ||
        inv.client.toLowerCase().includes(q) ||
        inv.clientEmail.toLowerCase().includes(q)
      );
    });
  }, [invoices, query, statusFilter]);

  const handleSaveInvoice = (saved: BillingInvoice) => {
    setInvoices((prev) => {
      const exists = prev.some((i) => i.id === saved.id);
      if (exists) return prev.map((i) => (i.id === saved.id ? saved : i));
      return [saved, ...prev];
    });
    setEditorOpen(false);
    setEditingInvoice(null);
    showNotice(editingInvoice ? `Updated ${saved.number}.` : `Created ${saved.number}.`);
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
      items: inv.items.map((it, idx) => ({ ...it, id: `dup-${Date.now()}-${idx}` })),
    };
    setInvoices((prev) => [copy, ...prev]);
    showNotice(`Duplicated ${inv.number} as ${num} (Draft).`);
  };

  const handleInlineStatusChange = (inv: BillingInvoice, nextStatus: InvoiceStatus) => {
    const { total } = computeInvoiceTotals(inv);
    setInvoices((prev) =>
      prev.map((row) => {
        if (row.id !== inv.id) return row;
        let nextPaid = row.paidAmount;
        if (nextStatus === 'Paid') nextPaid = total;
        else if (nextStatus === 'Draft' || nextStatus === 'Sent') nextPaid = 0;
        else if (nextStatus === 'Partially paid' && nextPaid === 0) {
          nextPaid = Math.round(total * 0.5);
        } else if (nextStatus === 'Partially paid' && nextPaid >= total) {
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

    setInvoices((prev) =>
      prev.map((row) =>
        row.id === paymentModalInv.id
          ? { ...row, paidAmount: nextPaid, status: nextStatus }
          : row
      )
    );
    showNotice(
      `Recorded ${formatCurrency(amt, 0)} on ${paymentModalInv.number} (${nextStatus}).`
    );
    setPaymentModalInv(null);
    setPaymentAmount('');
  };

  const handleConvertQuotation = (qt: QuotationItem) => {
    const num = nextInvoiceNumber(invoices);
    const today = new Date().toISOString().slice(0, 10);
    const newInv: BillingInvoice = {
      id: `bi-qt-${Date.now()}`,
      number: num,
      client: qt.client,
      clientEmail: qt.clientEmail,
      clientGstin: '',
      issueDate: today,
      dueDate: addDaysToIso(today, PAYMENT_TERMS_DAYS['Net 15']),
      terms: 'Net 15',
      status: 'Draft',
      discountPct: 0,
      taxPct: qt.taxPct,
      paidAmount: 0,
      notes: `Converted from quotation ${qt.number}.`,
      items: [{ id: `qtl-${Date.now()}`, description: qt.summary, qty: 1, rate: qt.amount }],
    };
    setInvoices((prev) => [newInv, ...prev]);
    setQuotations((prev) =>
      prev.map((row) => (row.id === qt.id ? { ...row, status: 'Converted' } : row))
    );
    showNotice(`Converted ${qt.number} into ${num} (Draft).`);
  };

  const handleToggleRetainer = (id: string) => {
    setRetainers((prev) => prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r)));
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
    setInvoices((prev) => [inv, ...prev]);
    showNotice(`Generated ${num} for ${ret.client} (Sent).`);
  };

  const handleSelectCnInvoice = (ref: string) => {
    setCnInvoiceRef(ref);
    const found = invoices.find((i) => i.number === ref);
    if (found) setCnClient(found.client);
  };

  const handleIssueCreditNote = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(cnAmount) || 0);
    if (!amt || !cnReason.trim()) return;
    const nextIdx = 16 + creditNotes.length;
    const note: CreditNote = {
      id: `cn-${Date.now()}`,
      number: `CN-00${nextIdx}`,
      invoiceRef: cnInvoiceRef,
      client: cnClient,
      amount: amt,
      reason: cnReason.trim(),
      issueDate: new Date().toISOString().slice(0, 10),
    };
    setCreditNotes((prev) => [note, ...prev]);
    setCnAmount('');
    setCnReason('');
    showNotice(`Issued ${note.number} against ${note.invoiceRef}.`);
  };

  const handleToggleReminder = (id: string) => {
    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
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

      {/* Top 4-Metric Billing KPI Strip */}
      <section className="glass-surface rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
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

      {/* Main Billing Workspace */}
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
            onClick={() => {
              setEditingInvoice(null);
              setEditorOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0c605a] text-white text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Invoice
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

            <div className="glass-subcard rounded-[20px] p-5 overflow-x-auto reditus-scroll">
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
                        No invoices match your filter.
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
                            <div className="font-semibold text-[#0F766E] dark:text-[#7ccfd5] tabular-nums">
                              {inv.number}
                            </div>
                            <div className="text-[11px] text-[#6d8288] dark:text-[#8ea5aa]">
                              {inv.discountPct > 0 ? `${inv.discountPct}% disc · ` : ''}GST {inv.taxPct}%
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
                            <select
                              value={inv.status}
                              aria-label={`Change status for ${inv.number}`}
                              onChange={(e) =>
                                handleInlineStatusChange(inv, e.target.value as InvoiceStatus)
                              }
                              className={`px-2.5 py-1 rounded-full text-[12px] font-semibold border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F766E] ${STATUS_PILL_STYLES[inv.status]}`}
                            >
                              {ALL_STATUSES.map((s) => (
                                <option
                                  key={s}
                                  value={s}
                                  className="bg-white text-[#171B1E] dark:bg-[#1a2428] dark:text-white"
                                >
                                  {s}
                                </option>
                              ))}
                            </select>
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
                              <button
                                type="button"
                                title="Preview / Save PDF"
                                aria-label={`Preview PDF for ${inv.number}`}
                                onClick={() => setPreviewInvoice(inv)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0F766E] dark:text-[#7ccfd5] hover:bg-[#0F766E]/10 cursor-pointer"
                              >
                                <FileText className="w-4 h-4" />
                              </button>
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

        {/* Sub-tab 2: Quotations & Estimates */}
        {subTab === 'quotations' && (
          <div className="glass-subcard rounded-[20px] p-5 overflow-x-auto reditus-scroll">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                  Quotations & estimates
                </h3>
                <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                  Convert approved client estimates into draft invoices in one click.
                </p>
              </div>
            </div>
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
                  <th className="pb-3 font-medium">Quote #</th>
                  <th className="pb-3 font-medium">Client & Scope</th>
                  <th className="pb-3 font-medium">Valid Until</th>
                  <th className="pb-3 font-medium text-right">Estimate (excl. GST)</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
                {quotations.map((qt) => (
                  <tr key={qt.id} className="hover:bg-white/35 dark:hover:bg-white/[0.04]">
                    <td className="py-3.5 pr-3 font-semibold text-[#0F766E] dark:text-[#7ccfd5] tabular-nums">
                      {qt.number}
                    </td>
                    <td className="py-3.5 pr-3">
                      <div className="font-semibold text-[#111e22] dark:text-white">
                        {qt.client}
                      </div>
                      <div className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">
                        {qt.summary}
                      </div>
                    </td>
                    <td className="py-3.5 pr-3 tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                      {qt.validUntil}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#111e22] dark:text-white">
                      {formatCurrency(qt.amount, 0)}
                    </td>
                    <td className="py-3.5 pr-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${
                          qt.status === 'Converted' || qt.status === 'Approved'
                            ? STATUS_PILL_STYLES.Paid
                            : qt.status === 'Sent'
                              ? STATUS_PILL_STYLES.Sent
                              : STATUS_PILL_STYLES.Draft
                        }`}
                      >
                        {qt.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      {qt.status === 'Converted' ? (
                        <span className="text-[12px] font-medium text-[#5e7379] dark:text-[#9cb2b7]">
                          Invoiced
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleConvertQuotation(qt)}
                          className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-[#0F766E] hover:bg-[#0c605a] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Convert to Invoice
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Sub-tab 3: Recurring Retainers */}
        {subTab === 'retainers' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {retainers.map((ret) => {
              const totalWithTax = Math.round(ret.amount * (1 + ret.taxPct / 100));
              return (
                <div
                  key={ret.id}
                  className="glass-subcard rounded-[20px] p-5 flex flex-col justify-between gap-4"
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
                      className="flex-1 h-9 px-3 rounded-xl bg-[#0F766E] hover:bg-[#0c605a] text-white text-[12.5px] font-semibold cursor-pointer"
                    >
                      Generate Invoice
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Sub-tab 4: Credit Notes & Automated Reminders */}
        {subTab === 'credits' && (
          <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
            <div className="xl:col-span-3 flex flex-col gap-4">
              <div className="glass-subcard rounded-[20px] p-5 overflow-x-auto">
                <div className="flex items-center gap-2 mb-3">
                  <ReceiptText className="w-4 h-4 text-[#0F766E] dark:text-[#7ccfd5]" />
                  <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                    Credit notes
                  </h3>
                </div>
                <table className="w-full text-left border-collapse min-w-[500px]">
                  <thead>
                    <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
                      <th className="pb-2.5 font-medium">Credit Note</th>
                      <th className="pb-2.5 font-medium">Invoice Ref</th>
                      <th className="pb-2.5 font-medium">Client & Reason</th>
                      <th className="pb-2.5 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
                    {creditNotes.map((cn) => (
                      <tr key={cn.id}>
                        <td className="py-3 pr-3 font-semibold text-[#0F766E] dark:text-[#7ccfd5] tabular-nums">
                          <div>{cn.number}</div>
                          <div className="text-[11px] font-normal text-[#6d8288] dark:text-[#8ea5aa]">
                            {cn.issueDate}
                          </div>
                        </td>
                        <td className="py-3 pr-3 tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                          {cn.invoiceRef}
                        </td>
                        <td className="py-3 pr-3">
                          <div className="font-medium text-[#111e22] dark:text-white">
                            {cn.client}
                          </div>
                          <div className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">
                            {cn.reason}
                          </div>
                        </td>
                        <td className="py-3 text-right tabular-nums font-semibold text-[#B45309] dark:text-[#F6B95E]">
                          - {formatCurrency(cn.amount, 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <form
                onSubmit={handleIssueCreditNote}
                className="glass-subcard rounded-[20px] p-5 flex flex-col gap-3"
              >
                <h4 className="text-[14.5px] font-semibold text-[#111e22] dark:text-white">
                  Issue credit note
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={cnInvoiceRef}
                    aria-label="Reference invoice"
                    onChange={(e) => handleSelectCnInvoice(e.target.value)}
                    className="h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
                  >
                    {invoices.map((i) => (
                      <option
                        key={i.id}
                        value={i.number}
                        className="bg-white text-[#171B1E] dark:bg-[#1a2428] dark:text-white"
                      >
                        {i.number} · {i.client}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    required
                    value={cnAmount}
                    onChange={(e) => setCnAmount(e.target.value)}
                    placeholder="Amount (₹)"
                    className="h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white"
                  />
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0c605a] text-white text-[13px] font-semibold cursor-pointer"
                  >
                    Issue Credit Note
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={cnReason}
                  onChange={(e) => setCnReason(e.target.value)}
                  placeholder="Reason (e.g. Service credit, scope adjustment)"
                  className="h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
                />
              </form>
            </div>

            <div className="xl:col-span-2 glass-subcard rounded-[20px] p-5 flex flex-col gap-3 h-fit">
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
          </div>
        )}
      </section>

      {/* Create / Edit Modal */}
      {editorOpen && (
        <InvoiceEditorModal
          initial={editingInvoice}
          nextNumber={nextInvoiceNumber(invoices)}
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
                className="h-9 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0c605a] text-white text-[13px] font-semibold cursor-pointer"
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
