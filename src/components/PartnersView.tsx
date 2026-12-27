import React, { useState } from 'react';
import { CheckCircle2, FileText, Download, Printer, X, SlidersHorizontal, FileSpreadsheet } from 'lucide-react';
import {
  DistributionEntry,
  INITIAL_DISTRIBUTIONS,
  INITIAL_PARTNERS,
  POOL_DISTRIBUTABLE_PROFIT,
  PartnerProfile,
  WORKING_CAPITAL_RESERVE,
} from '../data/partnersData';
import { formatCurrency } from '../data/financeData';
import { ThemedSelect } from './ThemedSelect';
import { MonthlyFounderPackModal, type FounderPackData } from './MonthlyFounderPackModal';

interface PartnersViewProps {
  partners?: PartnerProfile[];
  distributions?: DistributionEntry[];
  netProfit?: number;
  revenueBilled?: number;
  cashCollected?: number;
  totalExpenses?: number;
  monthlyBurn?: number;
  openReceivables?: number;
  forecast30dNet?: number;
  companyRetainedPct?: number;
  reserveMonths?: number;
  onChangeCompanyRetainedPct?: (pct: number) => void;
  onChangeReserveMonths?: (months: number) => void;
  onSettlePartner?: (partner: PartnerProfile) => void;
}

export const PartnersView: React.FC<PartnersViewProps> = ({
  partners: externalPartners,
  distributions: externalDistributions,
  netProfit = 863000,
  revenueBilled = 1845000,
  cashCollected = 1280000,
  totalExpenses = 982000,
  monthlyBurn = 320000,
  openReceivables = 0,
  forecast30dNet = 0,
  companyRetainedPct = 40,
  reserveMonths = 3,
  onChangeCompanyRetainedPct,
  onChangeReserveMonths,
  onSettlePartner,
}) => {
  const [localPartners, setLocalPartners] = useState<PartnerProfile[]>(INITIAL_PARTNERS);
  const [localDistributions, setLocalDistributions] = useState<DistributionEntry[]>(INITIAL_DISTRIBUTIONS);
  const [localRetainedPct, setLocalRetainedPct] = useState(companyRetainedPct);
  const [localReserveMonths, setLocalReserveMonths] = useState(reserveMonths);

  const partners = externalPartners ?? localPartners;
  const distributions = externalDistributions ?? localDistributions;
  const retainedPct = onChangeCompanyRetainedPct ? companyRetainedPct : localRetainedPct;
  const rMonths = onChangeReserveMonths ? reserveMonths : localReserveMonths;

  const setRetainedPct = (pct: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (onChangeCompanyRetainedPct) onChangeCompanyRetainedPct(clamped);
    else setLocalRetainedPct(clamped);
  };

  const setReserveMonths = (m: number) => {
    if (onChangeReserveMonths) onChangeReserveMonths(m);
    else setLocalReserveMonths(m);
  };

  // Real profit split & reserve buffer waterfall
  const companyRetainedAmount = Math.round((netProfit * retainedPct) / 100);
  const afterRetention = Math.max(0, netProfit - companyRetainedAmount);
  const targetReserve = Math.round(monthlyBurn * rMonths);
  const reserveShortfall = rMonths > 0 ? Math.max(0, targetReserve - WORKING_CAPITAL_RESERVE) : 0;
  const pool =
    netProfit > 0 ? Math.max(0, afterRetention - reserveShortfall) : POOL_DISTRIBUTABLE_PROFIT;

  const [statementPartnerId, setStatementPartnerId] = useState<string>(partners[0]?.id || INITIAL_PARTNERS[0].id);
  const [statementModalOpen, setStatementModalOpen] = useState(false);
  const [founderPackOpen, setFounderPackOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const totalWithdrawn = partners.reduce((s, p) => s + p.withdrawnYtd, 0);
  const totalPending = partners.reduce((s, p) => s + p.pendingSettlement, 0);
  const reservePct = targetReserve > 0 ? Math.min(100, (WORKING_CAPITAL_RESERVE / targetReserve) * 100) : 100;

  const handleSettle = (partner: PartnerProfile) => {
    if (partner.pendingSettlement <= 0) return;
    const amt = partner.pendingSettlement;
    if (onSettlePartner) {
      onSettlePartner(partner);
    } else {
      setLocalPartners((prev) =>
        prev.map((p) =>
          p.id === partner.id
            ? { ...p, withdrawnYtd: p.withdrawnYtd + amt, pendingSettlement: 0 }
            : p
        )
      );
      setLocalDistributions((prev) =>
        prev.map((d) =>
          d.partnerId === partner.id && d.status === 'Pending' ? { ...d, status: 'Settled' } : d
        )
      );
    }
    setNotice(`Settled ${formatCurrency(amt, 0)} payout to ${partner.name} and logged outgoing payment.`);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const statementPartner = partners.find((p) => p.id === statementPartnerId) || partners[0];
  const partnerEntries = distributions.filter((d) => d.partnerId === statementPartner.id);
  const statementEntitlement = Math.round((pool * statementPartner.ownershipPct) / 100);

  const openPartnerStatement = (partnerId: string) => {
    setStatementPartnerId(partnerId);
    setStatementModalOpen(true);
  };

  const handleExportStatementCsv = (partner: PartnerProfile, entries: DistributionEntry[]) => {
    const rows = [
      ['Partner Statement', partner.name, partner.role, `${partner.ownershipPct}% Equity`],
      ['Date', 'Period', 'Type', 'Note', 'Amount (INR)', 'Status'],
      ...entries.map((d) => [d.date, d.period, d.type, d.note, String(d.amount), d.status]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `partner-statement-${partner.name.toLowerCase().replace(/\s+/g, '-')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setNotice(`Exported statement CSV for ${partner.name}.`);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const founderPackData: FounderPackData = {
    periodLabel: 'December 2026',
    revenueBilled,
    cashCollected,
    totalExpenses,
    netProfit,
    marginPct: revenueBilled > 0 ? (netProfit / revenueBilled) * 100 : 0,
    companyRetainedPct: retainedPct,
    companyRetainedAmount,
    reserveMonths: rMonths,
    monthlyBurn,
    currentReserve: WORKING_CAPITAL_RESERVE,
    targetReserve,
    reserveShortfall,
    distributablePool: pool,
    openReceivables,
    forecast30dNet,
    partners,
  };

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <div role="status" className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0F766E] text-white text-[13px] font-medium shadow-md">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* KPI Strip */}
      <section className="glass-panel rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
            Distributable pool ({100 - retainedPct}%)
          </span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2] mt-2">
            {formatCurrency(pool, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
            Company retained ({retainedPct}%)
          </span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#111e22] dark:text-white mt-2">
            {formatCurrency(companyRetainedAmount, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
            Withdrawn YTD
          </span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#111e22] dark:text-white mt-2">
            {formatCurrency(totalWithdrawn, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
            Pending settlements
          </span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#B45309] dark:text-[#F6B95E] mt-2">
            {formatCurrency(totalPending, 0)}
          </span>
        </div>
      </section>

      {/* Profit Split & Reserve Buffer Rule Controls + Founder Pack Export */}
      <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-[#0F766E] dark:text-[#45D1C2]" />
            <div>
              <h2 className="text-[16.5px] font-semibold text-[#111e22] dark:text-white">
                Profit split & reserve buffer rules
              </h2>
              <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">
                Retain {retainedPct}% for company growth and maintain a {rMonths}-month operating runway before founder payouts.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFounderPackOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[12.5px] font-medium whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Monthly Founder Pack
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Controls */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
                  Company retention (%)
                </label>
                <span className="text-[13px] font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2]">
                  {retainedPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={80}
                step={5}
                value={retainedPct}
                onChange={(e) => setRetainedPct(Number(e.target.value))}
                className="w-full accent-[#0F766E] cursor-pointer"
              />
              <div className="flex items-center gap-1.5">
                {[30, 40, 50].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRetainedPct(preset)}
                    className={`px-2.5 py-1 rounded-lg text-[11.5px] font-semibold cursor-pointer transition-colors ${
                      retainedPct === preset
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-black/[0.05] dark:bg-white/[0.08] text-[#42585e] dark:text-[#b4c6ca]'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
                Operating reserve buffer
              </label>
              <ThemedSelect
                value={String(rMonths)}
                onChange={(val) => setReserveMonths(Number(val))}
                ariaLabel="Operating reserve buffer months"
                options={[
                  { value: '0', label: 'No holdback (0 months)', sublabel: 'Distribute full founder share' },
                  { value: '2', label: '2 months runway', sublabel: formatCurrency(monthlyBurn * 2, 0) },
                  { value: '3', label: '3 months runway', sublabel: formatCurrency(monthlyBurn * 3, 0) },
                  { value: '6', label: '6 months runway', sublabel: formatCurrency(monthlyBurn * 6, 0) },
                ]}
              />
              <p className="text-[11px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
                Est. monthly burn: {formatCurrency(monthlyBurn, 0)}
              </p>
            </div>
          </div>

          {/* Waterfall summary */}
          <div className="lg:col-span-6 glass-inner rounded-[16px] p-4 flex flex-col gap-2 text-[12.5px] tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#52686e] dark:text-[#a8bcc0]">Live net profit</span>
              <span className="font-semibold text-[#111e22] dark:text-white">{formatCurrency(netProfit, 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#52686e] dark:text-[#a8bcc0]">Company retained ({retainedPct}%)</span>
              <span className="font-medium text-[#B45309] dark:text-[#F6B95E]">− {formatCurrency(companyRetainedAmount, 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#52686e] dark:text-[#a8bcc0]">
                Reserve buffer shortfall ({rMonths} mo)
              </span>
              <span className={`font-medium ${reserveShortfall > 0 ? 'text-[#B45309] dark:text-[#F6B95E]' : 'text-[#0F766E] dark:text-[#45D1C2]'}`}>
                {reserveShortfall > 0 ? `− ${formatCurrency(reserveShortfall, 0)}` : '₹0 (fully funded)'}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-black/[0.06] dark:border-white/[0.08] text-[13.5px]">
              <span className="font-semibold text-[#111e22] dark:text-white">
                Each founder&apos;s 25% share
              </span>
              <span className="font-semibold text-[#0F766E] dark:text-[#45D1C2]">
                {formatCurrency(Math.round(pool * 0.25), 0)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Partner Profiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {partners.map((p) => {
          const entitlement = Math.round((pool * p.ownershipPct) / 100);
          return (
            <section key={p.id} className="glass-panel rounded-[24px] p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-2xl text-white font-bold text-[15px] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: p.accentColor }}
                  >
                    {p.initials}
                  </div>
                  <div>
                    <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white">{p.name}</h3>
                    <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">{p.role}</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[12px] font-semibold bg-[#e6f4f2] text-[#0F766E] dark:bg-[#0F766E]/25 dark:text-[#7ccfd5] tabular-nums">
                  {p.ownershipPct}%
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[12.5px]">
                <div className="glass-inner rounded-xl p-3">
                  <div className="text-[#6d8288]">Profit share</div>
                  <div className="font-semibold tabular-nums text-[#0F766E] dark:text-[#7ccfd5] mt-0.5">
                    {formatCurrency(entitlement, 0)}
                  </div>
                </div>
                <div className="glass-inner rounded-xl p-3">
                  <div className="text-[#6d8288]">Capital</div>
                  <div className="font-semibold tabular-nums text-[#111e22] dark:text-white mt-0.5">
                    {formatCurrency(p.capitalContributed, 0)}
                  </div>
                </div>
                <div className="glass-inner rounded-xl p-3">
                  <div className="text-[#6d8288]">Withdrawn YTD</div>
                  <div className="font-semibold tabular-nums text-[#111e22] dark:text-white mt-0.5">
                    {formatCurrency(p.withdrawnYtd, 0)}
                  </div>
                </div>
                <div className="glass-inner rounded-xl p-3">
                  <div className="text-[#6d8288]">Pending payout</div>
                  <div className={`font-semibold tabular-nums mt-0.5 ${p.pendingSettlement > 0 ? 'text-[#B45309] dark:text-[#F6B95E]' : 'text-[#0F766E] dark:text-[#45D1C2]'}`}>
                    {formatCurrency(p.pendingSettlement, 0)}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => openPartnerStatement(p.id)}
                  className="w-full h-9 px-3 rounded-xl inline-flex items-center justify-center gap-1.5 bg-black/[0.05] hover:bg-black/[0.09] dark:bg-white/[0.08] dark:hover:bg-white/[0.14] text-[12.5px] font-semibold text-[#111e22] dark:text-white whitespace-nowrap transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#45D1C2]" />
                  View Statement
                </button>
                {p.pendingSettlement > 0 && (
                  <button
                    type="button"
                    onClick={() => handleSettle(p)}
                    className="w-full h-9 px-3 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[12.5px] font-medium whitespace-nowrap transition-colors cursor-pointer"
                  >
                    Settle Payout
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Working Capital Reserve + Partner Statement */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
        <section className="xl:col-span-2 glass-panel rounded-[24px] p-5 flex flex-col gap-3">
          <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
            Operating reserve buffer
          </h3>
          <div className="text-[28px] font-semibold tabular-nums text-[#0F766E] dark:text-[#7ccfd5]">
            {formatCurrency(WORKING_CAPITAL_RESERVE, 0)}
          </div>
          <div className="h-3 rounded-full bg-black/[0.06] dark:bg-white/10 overflow-hidden">
            <div className="h-full rounded-full bg-[#0F766E] transition-[width] duration-300" style={{ width: `${reservePct}%` }} />
          </div>
          <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
            {targetReserve > 0
              ? `${reservePct.toFixed(0)}% of ${formatCurrency(targetReserve, 0)} (${rMonths}-month runway target) funded.`
              : 'Reserve holdback disabled — full founder share distributable.'}
          </p>
          <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-col gap-2">
            {partners.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-[12.5px]">
                <span className="text-[#111e22] dark:text-white font-medium">{p.name}</span>
                <span className="tabular-nums text-[#52686e] dark:text-[#b4c6ca]">{p.ownershipPct}% equity</span>
              </div>
            ))}
          </div>
        </section>

        <section className="xl:col-span-3 glass-panel rounded-[24px] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#0F766E]" />
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                Partner-wise statement · {statementPartner.name}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <div className="min-w-[180px]">
                <ThemedSelect
                  value={statementPartnerId}
                  onChange={setStatementPartnerId}
                  ariaLabel="Select partner statement"
                  triggerClassName="h-8 text-[12px] rounded-lg"
                  options={partners.map((p) => ({
                    value: p.id,
                    label: p.name,
                    sublabel: p.role,
                  }))}
                />
              </div>
              <button
                type="button"
                onClick={() => setStatementModalOpen(true)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[12px] font-medium whitespace-nowrap cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Open Statement
              </button>
            </div>
          </div>
          <div className="overflow-x-auto reditus-scroll">
          <table className="w-full text-left border-collapse text-[13px] min-w-[480px]">
            <thead>
              <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] text-[#60757b]">
                <th className="pb-2.5 font-medium">Date / Period</th>
                <th className="pb-2.5 font-medium">Type</th>
                <th className="pb-2.5 font-medium text-right">Amount</th>
                <th className="pb-2.5 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {partnerEntries.map((d) => (
                <tr key={d.id}>
                  <td className="py-3 pr-3 tabular-nums">
                    <div className="font-medium text-[#111e22] dark:text-white">{d.date}</div>
                    <div className="text-[11px] text-[#6d8288]">{d.period} · {d.note}</div>
                  </td>
                  <td className="py-3 pr-3 text-[#52686e] dark:text-[#b4c6ca]">{d.type}</td>
                  <td className="py-3 px-3 text-right tabular-nums font-semibold text-[#111e22] dark:text-white">
                    {formatCurrency(d.amount, 0)}
                  </td>
                  <td className="py-3 text-right">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${d.status === 'Settled' ? 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]' : 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]'}`}>
                      {d.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </section>
      </div>

      {/* Partner Statement Modal */}
      {statementModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setStatementModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto overflow-x-hidden reditus-scroll rounded-[24px] bg-white shadow-2xl border border-black/5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5 bg-[#f4f7f7] border-b border-black/[0.06] print:hidden">
              <span className="text-[13px] font-semibold text-[#172b31]">
                Partner Statement · {statementPartner.name}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleExportStatementCsv(statementPartner, partnerEntries)}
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
                  Print / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setStatementModalOpen(false)}
                  aria-label="Close partner statement"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#4f656b] hover:bg-black/[0.06] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-7 bg-white text-[#171B1E] flex flex-col gap-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/10 pb-5">
                <div className="flex flex-col gap-1.5">
                  <img
                    src="/assets/reditus-wordmark-dark.png"
                    alt="ReditusLabs"
                    className="h-8 w-auto object-contain object-left"
                  />
                  <div className="text-[11.5px] text-[#52525B]">
                    Bengaluru, KA · Founding Partner Distribution Ledger
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[19px] font-bold tracking-tight text-[#0F766E]">
                    PARTNER STATEMENT
                  </div>
                  <div className="text-[13px] font-semibold mt-0.5">{statementPartner.name}</div>
                  <div className="text-[12px] text-[#52525B]">
                    {statementPartner.role} · {statementPartner.ownershipPct}% Equity
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px]">
                <div className="rounded-xl bg-[#f4f8f7] border border-black/[0.05] p-3">
                  <div className="text-[#5e7379]">Profit share</div>
                  <div className="text-[15px] font-semibold tabular-nums text-[#0F766E] mt-0.5">
                    {formatCurrency(statementEntitlement, 0)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#f4f8f7] border border-black/[0.05] p-3">
                  <div className="text-[#5e7379]">Capital contributed</div>
                  <div className="text-[15px] font-semibold tabular-nums text-[#111e22] mt-0.5">
                    {formatCurrency(statementPartner.capitalContributed, 0)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#f4f8f7] border border-black/[0.05] p-3">
                  <div className="text-[#5e7379]">Withdrawn YTD</div>
                  <div className="text-[15px] font-semibold tabular-nums text-[#111e22] mt-0.5">
                    {formatCurrency(statementPartner.withdrawnYtd, 0)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#f4f8f7] border border-black/[0.05] p-3">
                  <div className="text-[#5e7379]">Pending payout</div>
                  <div
                    className={`text-[15px] font-semibold tabular-nums mt-0.5 ${
                      statementPartner.pendingSettlement > 0 ? 'text-[#B45309]' : 'text-[#0F766E]'
                    }`}
                  >
                    {formatCurrency(statementPartner.pendingSettlement, 0)}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px] min-w-[460px]">
                  <thead>
                    <tr className="border-y border-black/10 text-[11.5px] font-semibold text-[#52525B]">
                      <th className="py-2.5 pr-3">Date / Period</th>
                      <th className="py-2.5 pr-3">Type</th>
                      <th className="py-2.5 pr-3 text-right">Amount</th>
                      <th className="py-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.06]">
                    {partnerEntries.map((d) => (
                      <tr key={d.id}>
                        <td className="py-3 pr-3 tabular-nums">
                          <div className="font-medium text-[#111e22]">{d.date}</div>
                          <div className="text-[11px] text-[#6d8288]">
                            {d.period} · {d.note}
                          </div>
                        </td>
                        <td className="py-3 pr-3 text-[#52686e]">{d.type}</td>
                        <td className="py-3 pr-3 text-right tabular-nums font-semibold text-[#111e22]">
                          {formatCurrency(d.amount, 0)}
                        </td>
                        <td className="py-3 text-right">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              d.status === 'Settled'
                                ? 'bg-[#E6F4F2] text-[#0F766E]'
                                : 'bg-[#FEF3DF] text-[#B45309]'
                            }`}
                          >
                            {d.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-3 border-t border-black/10 flex items-center justify-between text-[11.5px] text-[#5e7379]">
                <span>{statementPartner.email}</span>
                <span>Equal 25% founder split · {retainedPct}% company retained</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Monthly Founder Pack Modal */}
      {founderPackOpen && (
        <MonthlyFounderPackModal
          data={founderPackData}
          onClose={() => setFounderPackOpen(false)}
        />
      )}
    </div>
  );
};
