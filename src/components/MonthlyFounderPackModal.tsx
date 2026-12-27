import React from 'react';
import { Download, Printer, X } from 'lucide-react';
import { PartnerProfile } from '../data/partnersData';
import { formatCurrency } from '../data/financeData';

export interface FounderPackData {
  periodLabel: string;
  revenueBilled: number;
  cashCollected: number;
  totalExpenses: number;
  netProfit: number;
  marginPct: number;
  companyRetainedPct: number;
  companyRetainedAmount: number;
  reserveMonths: number;
  monthlyBurn: number;
  currentReserve: number;
  targetReserve: number;
  reserveShortfall: number;
  distributablePool: number;
  openReceivables: number;
  forecast30dNet: number;
  partners: PartnerProfile[];
}

interface MonthlyFounderPackModalProps {
  data: FounderPackData;
  onClose: () => void;
}

export const MonthlyFounderPackModal: React.FC<MonthlyFounderPackModalProps> = ({
  data,
  onClose,
}) => {
  const handleExportCsv = () => {
    const rows: string[][] = [
      ['Reditus Labs — Monthly Founder Pack', data.periodLabel],
      [],
      ['Summary Metric', 'Amount (INR)'],
      ['Revenue Billed', String(Math.round(data.revenueBilled))],
      ['Cash Collected', String(Math.round(data.cashCollected))],
      ['Total Expenses', String(Math.round(data.totalExpenses))],
      ['Net Profit', String(Math.round(data.netProfit))],
      ['Net Margin (%)', `${data.marginPct.toFixed(1)}%`],
      [],
      ['Profit Split & Reserve Rules', 'Amount (INR)'],
      [`Company Retained (${data.companyRetainedPct}%)`, String(Math.round(data.companyRetainedAmount))],
      [`Reserve Buffer Target (${data.reserveMonths} mo runway)`, String(Math.round(data.targetReserve))],
      ['Current Operating Reserve', String(Math.round(data.currentReserve))],
      ['Reserve Shortfall Holdback', String(Math.round(data.reserveShortfall))],
      ['Distributable Founder Pool', String(Math.round(data.distributablePool))],
      [],
      ['Founder', 'Role', 'Equity (%)', 'Profit Share (INR)', 'Withdrawn YTD (INR)', 'Pending Payout (INR)'],
      ...data.partners.map((p) => [
        p.name,
        p.role,
        `${p.ownershipPct}%`,
        String(Math.round((data.distributablePool * p.ownershipPct) / 100)),
        String(Math.round(p.withdrawnYtd)),
        String(Math.round(p.pendingSettlement)),
      ]),
      [],
      ['Cash Outlook', 'Amount (INR)'],
      ['Open Receivables', String(Math.round(data.openReceivables))],
      ['Projected 30-Day Ending Cash', String(Math.round(data.forecast30dNet))],
    ];

    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reditus-founder-pack-${data.periodLabel.toLowerCase().replace(/\s+/g, '-')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto overflow-x-hidden reditus-scroll rounded-[24px] bg-white shadow-2xl border border-black/5"
      >
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5 bg-[#f4f7f7] border-b border-black/[0.06] print:hidden sticky top-0 z-10">
          <span className="text-[13px] font-semibold text-[#172b31]">
            Monthly Founder Pack · {data.periodLabel}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white border border-black/10 hover:bg-black/[0.03] text-[#172b31] text-[12px] font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[12px] font-medium cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close founder pack"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#4f656b] hover:bg-black/[0.06] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document */}
        <div id="printable-founder-pack" className="p-7 bg-white text-[#171B1E] flex flex-col gap-6">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/10 pb-5">
            <div className="flex flex-col gap-1.5">
              <img
                src="/assets/reditus-wordmark-dark.png"
                alt="ReditusLabs"
                className="h-8 w-auto object-contain object-left"
              />
              <div className="text-[11.5px] text-[#52525B]">
                Bengaluru, KA · Internal Executive Summary & Profit Distribution Pack
              </div>
            </div>
            <div className="text-right">
              <div className="text-[18px] font-bold tracking-tight text-[#0F766E]">
                MONTHLY FOUNDER PACK
              </div>
              <div className="text-[13px] font-semibold mt-0.5">{data.periodLabel}</div>
              <div className="text-[11.5px] text-[#52525B]">
                {data.companyRetainedPct}% company retained · Equal 25% founder split
              </div>
            </div>
          </div>

          {/* Executive KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px]">
            <div className="rounded-xl bg-[#f4f8f7] border border-black/[0.05] p-3">
              <div className="text-[#5e7379]">Revenue billed</div>
              <div className="text-[16px] font-semibold tabular-nums text-[#111e22] mt-0.5">
                {formatCurrency(data.revenueBilled, 0)}
              </div>
            </div>
            <div className="rounded-xl bg-[#f4f8f7] border border-black/[0.05] p-3">
              <div className="text-[#5e7379]">Cash collected</div>
              <div className="text-[16px] font-semibold tabular-nums text-[#0F766E] mt-0.5">
                {formatCurrency(data.cashCollected, 0)}
              </div>
            </div>
            <div className="rounded-xl bg-[#f4f8f7] border border-black/[0.05] p-3">
              <div className="text-[#5e7379]">Total expenses</div>
              <div className="text-[16px] font-semibold tabular-nums text-[#B45309] mt-0.5">
                {formatCurrency(data.totalExpenses, 0)}
              </div>
            </div>
            <div className="rounded-xl bg-[#f4f8f7] border border-black/[0.05] p-3">
              <div className="text-[#5e7379]">Net profit ({data.marginPct.toFixed(1)}%)</div>
              <div className="text-[16px] font-semibold tabular-nums text-[#0F766E] mt-0.5">
                {formatCurrency(data.netProfit, 0)}
              </div>
            </div>
          </div>

          {/* Profit Split & Reserve Buffer Breakdown */}
          <div className="rounded-xl border border-black/[0.08] p-4 flex flex-col gap-2 text-[13px]">
            <div className="text-[12px] font-semibold text-[#52686e] uppercase tracking-[0.04em] mb-1">
              Distribution Waterfall
            </div>
            <div className="flex justify-between tabular-nums">
              <span className="text-[#42585e]">Net profit</span>
              <span className="font-semibold text-[#111e22]">{formatCurrency(data.netProfit, 0)}</span>
            </div>
            <div className="flex justify-between tabular-nums">
              <span className="text-[#42585e]">Less company retention ({data.companyRetainedPct}%)</span>
              <span className="font-medium text-[#B45309]">− {formatCurrency(data.companyRetainedAmount, 0)}</span>
            </div>
            <div className="flex justify-between tabular-nums">
              <span className="text-[#42585e]">
                Less reserve buffer shortfall ({data.reserveMonths} mo × {formatCurrency(data.monthlyBurn, 0)})
              </span>
              <span className="font-medium text-[#B45309]">
                {data.reserveShortfall > 0 ? `− ${formatCurrency(data.reserveShortfall, 0)}` : '₹0 (funded)'}
              </span>
            </div>
            <div className="flex justify-between tabular-nums pt-2 border-t border-black/10 text-[14.5px]">
              <span className="font-semibold text-[#111e22]">Distributable founder pool</span>
              <span className="font-bold text-[#0F766E]">{formatCurrency(data.distributablePool, 0)}</span>
            </div>
          </div>

          {/* Partner Share Table */}
          <div>
            <div className="text-[12px] font-semibold text-[#52686e] uppercase tracking-[0.04em] mb-2">
              Founder 25% Entitlements
            </div>
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-y border-black/10 text-[11.5px] font-semibold text-[#52525B]">
                  <th className="py-2.5 pr-3">Founder</th>
                  <th className="py-2.5 pr-3">Equity</th>
                  <th className="py-2.5 pr-3 text-right">Share of Pool</th>
                  <th className="py-2.5 pr-3 text-right">Withdrawn YTD</th>
                  <th className="py-2.5 text-right">Pending Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {data.partners.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-[#111e22]">{p.name}</div>
                      <div className="text-[11px] text-[#6d8288]">{p.role}</div>
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums text-[#42585e]">{p.ownershipPct}%</td>
                    <td className="py-2.5 pr-3 text-right tabular-nums font-semibold text-[#0F766E]">
                      {formatCurrency(Math.round((data.distributablePool * p.ownershipPct) / 100), 0)}
                    </td>
                    <td className="py-2.5 pr-3 text-right tabular-nums text-[#111e22]">
                      {formatCurrency(p.withdrawnYtd, 0)}
                    </td>
                    <td className="py-2.5 text-right tabular-nums font-semibold text-[#B45309]">
                      {formatCurrency(p.pendingSettlement, 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cash Outlook Footer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-black/10 text-[12px]">
            <div className="rounded-xl bg-[#f4f8f7] p-3 flex justify-between items-center tabular-nums">
              <span className="text-[#5e7379]">Open client receivables</span>
              <span className="font-semibold text-[#111e22]">{formatCurrency(data.openReceivables, 0)}</span>
            </div>
            <div className="rounded-xl bg-[#f4f8f7] p-3 flex justify-between items-center tabular-nums">
              <span className="text-[#5e7379]">Projected 30-day cash balance</span>
              <span className="font-semibold text-[#0F766E]">{formatCurrency(data.forecast30dNet, 0)}</span>
            </div>
          </div>

          <div className="text-[11px] text-[#6d8288] flex justify-between pt-2 border-t border-black/[0.06]">
            <span>Generated {new Date().toLocaleDateString('en-IN')}</span>
            <span>Reditus Labs Pvt Ltd · Confidential</span>
          </div>
        </div>
      </div>
    </div>
  );
};
