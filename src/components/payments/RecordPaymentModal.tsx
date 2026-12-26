import React, { useState } from 'react';
import { X, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import {
  LINKABLE_INVOICES,
  PaymentDirection,
  PaymentMethod,
  PaymentRecord,
  ReconciliationStatus,
  generatePaymentReference,
} from '../../data/paymentsData';
import { formatCurrency } from '../../data/financeData';

interface RecordPaymentModalProps {
  defaultDirection?: PaymentDirection;
  onSave: (record: PaymentRecord) => void;
  onClose: () => void;
}

const METHODS: PaymentMethod[] = ['Bank Transfer', 'UPI', 'Card', 'Cash'];
const RECON_OPTIONS: ReconciliationStatus[] = ['Pending', 'Reconciled', 'Unreconciled'];

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  defaultDirection = 'Incoming',
  onSave,
  onClose,
}) => {
  const today = new Date().toISOString().slice(0, 10);

  const [direction, setDirection] = useState<PaymentDirection>(defaultDirection);
  const [selectedInvoice, setSelectedInvoice] = useState<string>(
    defaultDirection === 'Incoming' ? LINKABLE_INVOICES[0].number : ''
  );
  const [counterparty, setCounterparty] = useState<string>(
    defaultDirection === 'Incoming' ? LINKABLE_INVOICES[0].client : ''
  );
  const [method, setMethod] = useState<PaymentMethod>('Bank Transfer');
  const [reference, setReference] = useState<string>(generatePaymentReference('Bank Transfer'));
  const [amount, setAmount] = useState<string>(
    defaultDirection === 'Incoming'
      ? String(LINKABLE_INVOICES[0].total - LINKABLE_INVOICES[0].paidSoFar)
      : ''
  );
  const [date, setDate] = useState<string>(today);
  const [reconciliation, setReconciliation] = useState<ReconciliationStatus>('Pending');
  const [notes, setNotes] = useState<string>('');

  const linked =
    direction === 'Incoming'
      ? LINKABLE_INVOICES.find((inv) => inv.number === selectedInvoice)
      : undefined;
  const remaining = linked ? Math.max(0, linked.total - linked.paidSoFar) : 0;
  const numericAmount = Number(amount) || 0;
  const isPartial = Boolean(linked && numericAmount > 0 && numericAmount < remaining);

  const handleDirectionSwitch = (next: PaymentDirection) => {
    setDirection(next);
    if (next === 'Outgoing') {
      setSelectedInvoice('');
      setCounterparty('');
      setAmount('');
    } else {
      const first = LINKABLE_INVOICES[0];
      setSelectedInvoice(first.number);
      setCounterparty(first.client);
      setAmount(String(first.total - first.paidSoFar));
    }
  };

  const handleInvoiceChange = (invNum: string) => {
    setSelectedInvoice(invNum);
    const inv = LINKABLE_INVOICES.find((i) => i.number === invNum);
    if (inv) {
      setCounterparty(inv.client);
      setAmount(String(Math.max(0, inv.total - inv.paidSoFar)));
    }
  };

  const handleMethodChange = (nextMethod: PaymentMethod) => {
    setMethod(nextMethod);
    setReference(generatePaymentReference(nextMethod));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!counterparty.trim() || numericAmount <= 0) return;

    onSave({
      id: `pay-${Date.now()}`,
      date,
      direction,
      counterparty: counterparty.trim(),
      method,
      reference: reference.trim() || generatePaymentReference(method),
      invoiceRef: linked?.number || undefined,
      invoiceTotal: linked?.total,
      amount: numericAmount,
      isPartial,
      reconciliation,
      notes: notes.trim() || (isPartial ? 'Partial payment logged against invoice.' : `${method} ${direction.toLowerCase()} record.`),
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
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto reditus-scroll rounded-[24px] bg-white/95 dark:bg-[#142228]/95 backdrop-blur-xl border border-white dark:border-white/10 shadow-2xl p-6 flex flex-col gap-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[19px] font-semibold text-[#111e22] dark:text-white">
              Record payment
            </h2>
            <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
              Log incoming collections, partial settlements, or outgoing vendor payouts.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close record payment modal"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#5b7177] hover:bg-black/[0.05] dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Direction Switch */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06]">
          <button
            type="button"
            onClick={() => handleDirectionSwitch('Incoming')}
            className={`inline-flex items-center justify-center gap-1.5 h-9 rounded-xl text-[13px] font-semibold transition-colors cursor-pointer ${
              direction === 'Incoming'
                ? 'bg-[#0F766E] text-white shadow-sm'
                : 'text-[#42585e] dark:text-[#b4c6ca] hover:text-[#111e22]'
            }`}
          >
            <ArrowDownLeft className="w-4 h-4" />
            Incoming
          </button>
          <button
            type="button"
            onClick={() => handleDirectionSwitch('Outgoing')}
            className={`inline-flex items-center justify-center gap-1.5 h-9 rounded-xl text-[13px] font-semibold transition-colors cursor-pointer ${
              direction === 'Outgoing'
                ? 'bg-[#171B1E] text-white dark:bg-white dark:text-[#111e22] shadow-sm'
                : 'text-[#42585e] dark:text-[#b4c6ca] hover:text-[#111e22]'
            }`}
          >
            <ArrowUpRight className="w-4 h-4" />
            Outgoing
          </button>
        </div>

        {direction === 'Incoming' && (
          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Link to invoice (optional)
            </label>
            <select
              value={selectedInvoice}
              onChange={(e) => handleInvoiceChange(e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            >
              <option value="">No linked invoice (unapplied receipt)</option>
              {LINKABLE_INVOICES.map((inv) => (
                <option key={inv.number} value={inv.number}>
                  {inv.number} · {inv.client} (Balance {formatCurrency(inv.total - inv.paidSoFar, 0)})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              {direction === 'Incoming' ? 'Client / Payer' : 'Vendor / Payee'}
            </label>
            <input
              type="text"
              required
              value={counterparty}
              onChange={(e) => setCounterparty(e.target.value)}
              placeholder={direction === 'Incoming' ? 'Client name' : 'AWS India, Payroll...'}
              className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Amount (₹)
            </label>
            <input
              type="number"
              min={1}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
            {isPartial && linked && (
              <p className="text-[11px] font-medium text-[#B45309] dark:text-[#F6B95E] mt-1">
                Partial payment — {formatCurrency(remaining - numericAmount, 0)} will remain due on {linked.number}.
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Payment Method
            </label>
            <select
              value={method}
              onChange={(e) => handleMethodChange(e.target.value as PaymentMethod)}
              className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            >
              {METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Payment Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Transaction Reference
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="UTR / UPI ref / Receipt #"
              className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[12.5px] tabular-nums font-mono text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Bank Reconciliation
            </label>
            <select
              value={reconciliation}
              onChange={(e) => setReconciliation(e.target.value as ReconciliationStatus)}
              className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            >
              {RECON_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
            Notes (optional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Settlement note, milestone detail, or voucher info..."
            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[12.5px] text-[#111e22] dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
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
            Save Payment
          </button>
        </div>
      </form>
    </div>
  );
};
