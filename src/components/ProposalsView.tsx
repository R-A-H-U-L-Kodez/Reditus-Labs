import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, FileText } from 'lucide-react';
import { INITIAL_QUOTATIONS, QuotationItem, STATUS_PILL_STYLES } from '../data/billingData';
import { formatCurrency } from '../data/financeData';

export const ProposalsView: React.FC = () => {
  const [proposals, setProposals] = useState<QuotationItem[]>(INITIAL_QUOTATIONS);
  const [notice, setNotice] = useState<string | null>(null);

  const advance = (id: string, nextStatus: QuotationItem['status']) => {
    setProposals((prev) => prev.map((p) => (p.id === id ? { ...p, status: nextStatus } : p)));
    setNotice(`Proposal marked ${nextStatus}.`);
    window.setTimeout(() => setNotice(null), 2800);
  };

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <div role="status" className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0F766E] text-white text-[13px] font-medium shadow-md">
          <CheckCircle2 className="w-4 h-4" />
          {notice}
        </div>
      )}

      <section className="glass-surface rounded-[24px] p-5 lg:p-6 overflow-x-auto reditus-scroll">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="w-4 h-4 text-[#0F766E]" />
          <h2 className="text-[18px] font-semibold text-[#111e22] dark:text-white">
            Active client proposals & estimates
          </h2>
        </div>

        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] text-[#60757b]">
              <th className="pb-3 font-medium">Proposal #</th>
              <th className="pb-3 font-medium">Client & Scope</th>
              <th className="pb-3 font-medium">Valid Until</th>
              <th className="pb-3 font-medium text-right">Estimate (excl. GST)</th>
              <th className="pb-3 font-medium">Status</th>
              <th className="pb-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
            {proposals.map((p) => (
              <tr key={p.id}>
                <td className="py-3.5 pr-3 font-semibold text-[#0F766E] dark:text-[#7ccfd5] tabular-nums">
                  {p.number}
                </td>
                <td className="py-3.5 pr-3">
                  <div className="font-semibold text-[#111e22] dark:text-white">{p.client}</div>
                  <div className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">{p.summary}</div>
                </td>
                <td className="py-3.5 pr-3 tabular-nums text-[#52686e] dark:text-[#b4c6ca]">{p.validUntil}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#111e22] dark:text-white">
                  {formatCurrency(p.amount, 0)}
                </td>
                <td className="py-3.5 pr-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${
                      p.status === 'Approved' || p.status === 'Converted'
                        ? STATUS_PILL_STYLES.Paid
                        : p.status === 'Sent'
                          ? STATUS_PILL_STYLES.Sent
                          : STATUS_PILL_STYLES.Draft
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="py-3.5 text-right">
                  {p.status === 'Draft' ? (
                    <button
                      type="button"
                      onClick={() => advance(p.id, 'Sent')}
                      className="h-8 px-3 rounded-lg bg-[#0F766E] text-white text-[12px] font-semibold cursor-pointer"
                    >
                      Send Proposal
                    </button>
                  ) : p.status === 'Sent' ? (
                    <button
                      type="button"
                      onClick={() => advance(p.id, 'Approved')}
                      className="h-8 px-3 rounded-lg bg-[#0F766E] text-white text-[12px] font-semibold cursor-pointer"
                    >
                      Mark Approved
                    </button>
                  ) : p.status === 'Approved' ? (
                    <button
                      type="button"
                      onClick={() => advance(p.id, 'Converted')}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-[#0F766E] text-white text-[12px] font-semibold cursor-pointer"
                    >
                      Convert
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span className="text-[12px] font-medium text-[#0F766E] dark:text-[#45D1C2]">Converted</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
};
