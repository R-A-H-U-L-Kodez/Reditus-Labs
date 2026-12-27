import React, { useState } from 'react';
import { X, Upload, Paperclip, Trash2 } from 'lucide-react';
import {
  BillingInvoice,
  InvoiceStatus,
  PAYMENT_TERMS_DAYS,
  addDaysToIso,
  computeInvoiceTotals,
} from '../../data/billingData';
import { formatCurrency } from '../../data/financeData';
import { ThemedCombobox, ThemedSelect } from '../ThemedSelect';

const STATUS_DOT: Record<InvoiceStatus, string> = {
  Sent: '#2A9D8F',
  Paid: '#0F766E',
  'Partially paid': '#D97706',
  Overdue: '#B45309',
  Draft: '#6B7280',
};

interface InvoiceEditorModalProps {
  initial?: BillingInvoice | null;
  nextNumber: string;
  clientNames?: string[];
  prefill?: { client?: string; amount?: number; description?: string } | null;
  onSave: (invoice: BillingInvoice) => void;
  onClose: () => void;
}

const ALL_STATUSES: InvoiceStatus[] = ['Sent', 'Paid', 'Partially paid', 'Overdue', 'Draft'];

export const InvoiceEditorModal: React.FC<InvoiceEditorModalProps> = ({
  initial,
  nextNumber,
  clientNames = [],
  prefill = null,
  onSave,
  onClose,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const initialTotal = initial ? computeInvoiceTotals(initial).total : 0;

  const [number, setNumber] = useState(initial?.number || nextNumber);
  const [amount, setAmount] = useState(
    initialTotal > 0 ? String(initialTotal) : prefill?.amount ? String(prefill.amount) : ''
  );
  const [client, setClient] = useState(initial?.client || prefill?.client || '');
  const [status, setStatus] = useState<InvoiceStatus>(initial?.status || 'Sent');
  const [paidAmount, setPaidAmount] = useState(
    initial?.paidAmount ? String(initial.paidAmount) : ''
  );
  const [attachmentName, setAttachmentName] = useState(initial?.attachmentName || '');
  const [attachmentUrl, setAttachmentUrl] = useState(initial?.attachmentUrl || '');

  const numericAmount = Math.max(0, Number(amount) || 0);
  const numericPaid = Math.max(0, Number(paidAmount) || 0);

  const handleAttachPdf = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (attachmentUrl && attachmentUrl.startsWith('blob:') && attachmentUrl !== initial?.attachmentUrl) {
      URL.revokeObjectURL(attachmentUrl);
    }
    const url = URL.createObjectURL(file);
    setAttachmentName(file.name);
    setAttachmentUrl(url);
    e.target.value = '';
  };

  const clearAttachment = () => {
    if (attachmentUrl && attachmentUrl.startsWith('blob:') && attachmentUrl !== initial?.attachmentUrl) {
      URL.revokeObjectURL(attachmentUrl);
    }
    setAttachmentName('');
    setAttachmentUrl('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNumber = number.trim();
    if (!trimmedNumber || numericAmount <= 0) return;

    const finalPaid =
      status === 'Paid'
        ? numericAmount
        : status === 'Partially paid'
          ? Math.min(numericPaid, numericAmount)
          : 0;

    onSave({
      id: initial?.id || `bi-${Date.now()}`,
      number: trimmedNumber,
      client: client.trim() || 'Client',
      clientEmail: initial?.clientEmail || '',
      clientGstin: initial?.clientGstin || '',
      issueDate: initial?.issueDate || today,
      dueDate: initial?.dueDate || addDaysToIso(today, PAYMENT_TERMS_DAYS['Net 15']),
      terms: initial?.terms || 'Net 15',
      status,
      discountPct: 0,
      taxPct: 0,
      paidAmount: finalPaid,
      notes: initial?.notes || '',
      items: [
        {
          id: initial?.items?.[0]?.id || `item-${Date.now()}`,
          description:
            initial?.items?.[0]?.description ||
            prefill?.description ||
            `Invoice ${trimmedNumber}`,
          qty: 1,
          rate: Math.round(numericAmount),
        },
      ],
      attachmentName: attachmentName || undefined,
      attachmentUrl: attachmentUrl || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 dark:bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[24px] bg-white/95 dark:bg-[#142228]/95 backdrop-blur-xl border border-white dark:border-white/10 shadow-2xl p-6 flex flex-col gap-5"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[19px] font-semibold text-[#111e22] dark:text-white">
              {initial ? `Edit ${initial.number}` : 'Log Invoice'}
            </h2>
            <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5">
              Enter the invoice number and amount. Optionally attach the PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#5b7177] hover:bg-black/[0.05] dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3.5">
          <div>
            <label className="block text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Invoice Number
            </label>
            <input
              type="text"
              required
              autoFocus
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              placeholder="INV-2050"
              className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[14px] font-medium tabular-nums text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Amount (₹)
            </label>
            <input
              type="number"
              required
              min={1}
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="250000"
              className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[15px] font-semibold tabular-nums text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
            {numericAmount > 0 && (
              <p className="text-[11.5px] text-[#0F766E] dark:text-[#45D1C2] font-medium tabular-nums mt-1">
                {formatCurrency(numericAmount, 0)}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                Client (optional)
              </label>
              <ThemedCombobox
                value={client}
                onChange={setClient}
                suggestions={clientNames}
                placeholder="Client name"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                Status
              </label>
              <ThemedSelect<InvoiceStatus>
                value={status}
                onChange={setStatus}
                ariaLabel="Invoice status"
                options={ALL_STATUSES.map((s) => ({
                  value: s,
                  label: s,
                  dotColor: STATUS_DOT[s],
                }))}
              />
            </div>
          </div>

          {status === 'Partially paid' && (
            <div>
              <label className="block text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                Amount received so far (₹)
              </label>
              <input
                type="number"
                min={0}
                max={numericAmount || undefined}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder="0"
                className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
          )}

          <div>
            <label className="block text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Attach Invoice PDF (optional)
            </label>
            {attachmentName ? (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#E6F4F2]/70 dark:bg-[#0F3130]/50 border border-[#0F766E]/25 text-[12.5px]">
                <span className="inline-flex items-center gap-2 min-w-0 text-[#0F766E] dark:text-[#45D1C2] font-medium">
                  <Paperclip className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{attachmentName}</span>
                </span>
                <button
                  type="button"
                  onClick={clearAttachment}
                  aria-label="Remove attachment"
                  className="text-[#5e7379] hover:text-[#B45309] cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 h-10 rounded-xl border border-dashed border-[#2A9D8F]/60 bg-[#E6F4F2]/40 dark:bg-[#0F3130]/35 text-[12.5px] font-medium text-[#0F766E] dark:text-[#45D1C2] cursor-pointer hover:opacity-90">
                <Upload className="w-4 h-4" />
                <span>Upload external PDF</span>
                <input type="file" accept=".pdf,application/pdf" className="sr-only" onChange={handleAttachPdf} />
              </label>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-xl bg-black/[0.05] dark:bg-white/10 text-[13px] font-semibold text-[#1c3036] dark:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-9 px-5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium cursor-pointer"
          >
            {initial ? 'Save' : 'Add Invoice'}
          </button>
        </div>
      </form>
    </div>
  );
};
