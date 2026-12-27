import React from 'react';
import { Printer, X } from 'lucide-react';
import {
  BillingInvoice,
  STATUS_PILL_STYLES,
  computeInvoiceTotals,
} from '../../data/billingData';
import { formatCurrency } from '../../data/financeData';

interface InvoicePdfModalProps {
  invoice: BillingInvoice;
  onClose: () => void;
}

export const InvoicePdfModal: React.FC<InvoicePdfModalProps> = ({ invoice, onClose }) => {
  const totals = computeInvoiceTotals(invoice);
  const balanceDue = Math.max(0, totals.total - invoice.paidAmount);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto overflow-x-hidden reditus-scroll rounded-[24px] bg-white shadow-2xl border border-black/5"
      >
        {/* Top Modal Controls (hidden on print) */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-[#f4f7f7] border-b border-black/[0.06] print:hidden">
          <span className="text-[13px] font-semibold text-[#172b31]">
            Branded Invoice Preview · {invoice.number}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[12.5px] font-medium cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#4f656b] hover:bg-black/[0.06] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Branded Sheet */}
        <div id="printable-invoice" className="p-8 bg-white text-[#171B1E] flex flex-col gap-6">
          <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-5">
            <div className="flex items-center gap-3">
              <img
                src="/assets/reditus-logo-hd.png"
                alt="Reditus Labs"
                className="w-10 h-10 object-contain"
              />
              <div>
                <div className="text-[20px] font-bold tracking-[-0.02em] text-[#171B1E]">
                  Reditus Labs
                </div>
                <div className="text-[11.5px] text-[#52525B]">
                  Bengaluru, KA · GSTIN 29AABCR8842M1Z6
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[22px] font-bold tracking-tight text-[#0F766E]">
                INVOICE
              </div>
              <div className="text-[13px] font-semibold tabular-nums mt-0.5">
                {invoice.number}
              </div>
              <span
                className={`inline-block mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_PILL_STYLES[invoice.status]}`}
              >
                {invoice.status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 text-[12.5px]">
            <div>
              <div className="text-[11px] font-semibold text-[#71717A] uppercase tracking-wider mb-1">
                Bill To
              </div>
              <div className="text-[14.5px] font-semibold text-[#171B1E]">{invoice.client}</div>
              {invoice.clientEmail && <div className="text-[#52525B]">{invoice.clientEmail}</div>}
              {invoice.clientGstin && (
                <div className="text-[#52525B] tabular-nums mt-0.5">
                  GSTIN: {invoice.clientGstin}
                </div>
              )}
            </div>
            <div className="text-right flex flex-col gap-1 tabular-nums">
              <div>
                <span className="text-[#71717A] mr-2">Issue date:</span>
                <span className="font-medium">{invoice.issueDate}</span>
              </div>
              <div>
                <span className="text-[#71717A] mr-2">Terms:</span>
                <span className="font-medium">{invoice.terms}</span>
              </div>
              <div>
                <span className="text-[#71717A] mr-2">Due date:</span>
                <span className="font-semibold text-[#0F766E]">{invoice.dueDate}</span>
              </div>
            </div>
          </div>

          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-y border-black/10 text-[11.5px] font-semibold text-[#52525B]">
                <th className="py-2.5">Description</th>
                <th className="py-2.5 text-right">Qty</th>
                <th className="py-2.5 text-right">Rate</th>
                <th className="py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06]">
              {invoice.items.map((it) => (
                <tr key={it.id}>
                  <td className="py-3 font-medium text-[#171B1E]">{it.description}</td>
                  <td className="py-3 text-right tabular-nums text-[#52525B]">{it.qty}</td>
                  <td className="py-3 text-right tabular-nums text-[#52525B]">
                    {formatCurrency(it.rate, 0)}
                  </td>
                  <td className="py-3 text-right tabular-nums font-semibold text-[#171B1E]">
                    {formatCurrency(it.qty * it.rate, 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-64 flex flex-col gap-1.5 text-[13px]">
              <div className="flex justify-between">
                <span className="text-[#52525B]">Subtotal</span>
                <span className="tabular-nums font-medium">{formatCurrency(totals.subtotal, 0)}</span>
              </div>
              {invoice.discountPct > 0 && (
                <div className="flex justify-between text-[#B45309]">
                  <span>Discount ({invoice.discountPct}%)</span>
                  <span className="tabular-nums">- {formatCurrency(totals.discount, 0)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#52525B]">GST ({invoice.taxPct}%)</span>
                <span className="tabular-nums font-medium">+ {formatCurrency(totals.tax, 0)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-black/15 text-[15px] font-bold text-[#171B1E]">
                <span>Total</span>
                <span className="tabular-nums">{formatCurrency(totals.total, 0)}</span>
              </div>
              {invoice.paidAmount > 0 && (
                <div className="flex justify-between text-[#0F766E] text-[12.5px]">
                  <span>Paid</span>
                  <span className="tabular-nums">- {formatCurrency(invoice.paidAmount, 0)}</span>
                </div>
              )}
              <div className="flex justify-between pt-1.5 text-[15px] font-bold text-[#0F766E]">
                <span>Balance due</span>
                <span className="tabular-nums">{formatCurrency(balanceDue, 0)}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-black/10 text-[12px] text-[#52525B] flex flex-col sm:flex-row justify-between gap-2">
            <p className="max-w-md">{invoice.notes}</p>
            <span className="text-[#71717A] shrink-0">billing@redituslabs.in</span>
          </div>
        </div>
      </div>
    </div>
  );
};
