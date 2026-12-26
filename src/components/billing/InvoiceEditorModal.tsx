import React, { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import {
  BillingInvoice,
  InvoiceLineItem,
  InvoiceStatus,
  PaymentTerms,
  PAYMENT_TERMS_DAYS,
  addDaysToIso,
  computeInvoiceTotals,
} from '../../data/billingData';
import { formatCurrency } from '../../data/financeData';

interface InvoiceEditorModalProps {
  initial?: BillingInvoice | null;
  nextNumber: string;
  onSave: (invoice: BillingInvoice) => void;
  onClose: () => void;
}

const ALL_STATUSES: InvoiceStatus[] = ['Draft', 'Sent', 'Partially paid', 'Paid', 'Overdue'];
const ALL_TERMS: PaymentTerms[] = ['Due on receipt', 'Net 7', 'Net 15', 'Net 30', 'Net 45'];

export const InvoiceEditorModal: React.FC<InvoiceEditorModalProps> = ({
  initial,
  nextNumber,
  onSave,
  onClose,
}) => {
  const today = new Date().toISOString().slice(0, 10);

  const [client, setClient] = useState(initial?.client || '');
  const [clientEmail, setClientEmail] = useState(initial?.clientEmail || '');
  const [clientGstin, setClientGstin] = useState(initial?.clientGstin || '');
  const [issueDate, setIssueDate] = useState(initial?.issueDate || today);
  const [terms, setTerms] = useState<PaymentTerms>(initial?.terms || 'Net 15');
  const [dueDate, setDueDate] = useState(
    initial?.dueDate || addDaysToIso(today, PAYMENT_TERMS_DAYS['Net 15'])
  );
  const [status, setStatus] = useState<InvoiceStatus>(initial?.status || 'Draft');
  const [discountPct, setDiscountPct] = useState(initial?.discountPct ?? 0);
  const [taxPct, setTaxPct] = useState(initial?.taxPct ?? 18);
  const [paidAmount, setPaidAmount] = useState(initial?.paidAmount ?? 0);
  const [notes, setNotes] = useState(
    initial?.notes || 'Please remit via NEFT/RTGS referencing the invoice number.'
  );
  const [items, setItems] = useState<InvoiceLineItem[]>(
    initial?.items?.length
      ? initial.items
      : [{ id: `item-${Date.now()}`, description: '', qty: 1, rate: 0 }]
  );

  const totals = computeInvoiceTotals({ items, discountPct, taxPct });

  const handleTermsChange = (nextTerms: PaymentTerms) => {
    setTerms(nextTerms);
    setDueDate(addDaysToIso(issueDate, PAYMENT_TERMS_DAYS[nextTerms]));
  };

  const handleIssueDateChange = (nextDate: string) => {
    setIssueDate(nextDate);
    setDueDate(addDaysToIso(nextDate, PAYMENT_TERMS_DAYS[terms]));
  };

  const updateItem = (idx: number, patch: Partial<InvoiceLineItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!client.trim()) return;
    const finalPaid =
      status === 'Paid' ? totals.total : status === 'Partially paid' ? Math.min(paidAmount, totals.total) : 0;

    onSave({
      id: initial?.id || `bi-${Date.now()}`,
      number: initial?.number || nextNumber,
      client: client.trim(),
      clientEmail: clientEmail.trim(),
      clientGstin: clientGstin.trim(),
      issueDate,
      dueDate,
      terms,
      status,
      discountPct: Math.max(0, Math.min(100, discountPct)),
      taxPct: Math.max(0, Math.min(50, taxPct)),
      paidAmount: finalPaid,
      notes: notes.trim(),
      items: items.map((it) => ({
        ...it,
        description: it.description.trim() || 'Professional services',
        qty: Math.max(1, Number(it.qty) || 1),
        rate: Math.max(0, Number(it.rate) || 0),
      })),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto reditus-scroll rounded-[24px] bg-white/95 dark:bg-[#142228]/95 backdrop-blur-xl border border-white dark:border-white/10 shadow-2xl p-6 flex flex-col gap-5"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[20px] font-semibold text-[#111e22] dark:text-white">
              {initial ? `Edit ${initial.number}` : `Create ${nextNumber}`}
            </h2>
            <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
              Configure line items, discounts, tax, payment terms, and status.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#5b7177] hover:bg-black/[0.05] dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Client Details */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Client Name
            </label>
            <input
              type="text"
              required
              value={client}
              onChange={(e) => setClient(e.target.value)}
              placeholder="Acme Ventures"
              className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Client Email
            </label>
            <input
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="billing@client.in"
              className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              GSTIN (optional)
            </label>
            <input
              type="text"
              value={clientGstin}
              onChange={(e) => setClientGstin(e.target.value)}
              placeholder="29AABCU9603R1ZM"
              className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>
        </div>

        {/* Dates, Terms, Status */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Issue Date
            </label>
            <input
              type="date"
              value={issueDate}
              onChange={(e) => handleIssueDateChange(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[12.5px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Payment Terms
            </label>
            <select
              value={terms}
              onChange={(e) => handleTermsChange(e.target.value as PaymentTerms)}
              className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[12.5px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            >
              {ALL_TERMS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Due Date
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[12.5px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
              className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[12.5px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            >
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Line Items */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[#1c3036] dark:text-white">
              Line Items
            </span>
            <button
              type="button"
              onClick={() =>
                setItems((prev) => [
                  ...prev,
                  { id: `item-${Date.now()}`, description: '', qty: 1, rate: 0 },
                ])
              }
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0F766E] dark:text-[#7ccfd5] hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add item
            </button>
          </div>
          {items.map((it, idx) => (
            <div key={it.id} className="grid grid-cols-1 sm:grid-cols-[1fr_80px_130px_36px] gap-2 items-center">
              <input
                type="text"
                placeholder="Description"
                value={it.description}
                onChange={(e) => updateItem(idx, { description: e.target.value })}
                className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
              <input
                type="number"
                min={1}
                value={it.qty}
                onChange={(e) => updateItem(idx, { qty: Number(e.target.value) || 1 })}
                className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
              <input
                type="number"
                min={0}
                value={it.rate || ''}
                placeholder="Rate ₹"
                onChange={(e) => updateItem(idx, { rate: Number(e.target.value) || 0 })}
                className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
              <button
                type="button"
                disabled={items.length <= 1}
                onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                aria-label="Remove item"
                className="h-9 w-9 rounded-lg flex items-center justify-center text-[#6c8086] hover:text-[#B45309] disabled:opacity-30 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        {/* Discount, Tax, Partial Paid & Totals */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                  Discount (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={discountPct}
                  onChange={(e) => setDiscountPct(Number(e.target.value) || 0)}
                  className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                  Tax / GST (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={taxPct}
                  onChange={(e) => setTaxPct(Number(e.target.value) || 0)}
                  className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white"
                />
              </div>
            </div>
            {status === 'Partially paid' && (
              <div>
                <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                  Amount received so far (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  max={totals.total}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(Number(e.target.value) || 0)}
                  className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white"
                />
              </div>
            )}
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Payment notes..."
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[12.5px] text-[#111e22] dark:text-white resize-none"
            />
          </div>

          <div className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] p-4 flex flex-col justify-center gap-2 text-[13px]">
            <div className="flex justify-between">
              <span className="text-[#5e7379] dark:text-[#9cb2b7]">Subtotal</span>
              <span className="tabular-nums font-medium text-[#111e22] dark:text-white">
                {formatCurrency(totals.subtotal, 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5e7379] dark:text-[#9cb2b7]">Discount ({discountPct}%)</span>
              <span className="tabular-nums text-[#B45309] dark:text-[#F6B95E]">
                - {formatCurrency(totals.discount, 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5e7379] dark:text-[#9cb2b7]">GST ({taxPct}%)</span>
              <span className="tabular-nums font-medium text-[#111e22] dark:text-white">
                + {formatCurrency(totals.tax, 0)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-black/[0.08] dark:border-white/[0.1] text-[16px] font-semibold text-[#0F766E] dark:text-[#7ccfd5]">
              <span>Total due</span>
              <span className="tabular-nums">{formatCurrency(totals.total, 0)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl bg-black/[0.05] dark:bg-white/10 text-[13px] font-semibold text-[#1c3036] dark:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-10 px-5 rounded-xl bg-[#0F766E] hover:bg-[#0c605a] text-white text-[13px] font-semibold cursor-pointer"
          >
            {initial ? 'Save Changes' : 'Create Invoice'}
          </button>
        </div>
      </form>
    </div>
  );
};
