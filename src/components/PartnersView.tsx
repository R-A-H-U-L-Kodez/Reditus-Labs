import React, { useState } from 'react';
import { CheckCircle2, FileText } from 'lucide-react';
import {
  DistributionEntry,
  INITIAL_DISTRIBUTIONS,
  INITIAL_PARTNERS,
  POOL_DISTRIBUTABLE_PROFIT,
  PartnerProfile,
  TARGET_RESERVE_AMOUNT,
  WORKING_CAPITAL_RESERVE,
} from '../data/partnersData';
import { formatCurrency } from '../data/financeData';

export const PartnersView: React.FC = () => {
  const [partners, setPartners] = useState<PartnerProfile[]>(INITIAL_PARTNERS);
  const [distributions, setDistributions] = useState<DistributionEntry[]>(INITIAL_DISTRIBUTIONS);
  const [statementPartnerId, setStatementPartnerId] = useState<string>(INITIAL_PARTNERS[0].id);
  const [notice, setNotice] = useState<string | null>(null);

  const totalCapital = partners.reduce((s, p) => s + p.capitalContributed, 0);
  const totalWithdrawn = partners.reduce((s, p) => s + p.withdrawnYtd, 0);
  const totalPending = partners.reduce((s, p) => s + p.pendingSettlement, 0);

  const handleSettle = (partner: PartnerProfile) => {
    if (partner.pendingSettlement <= 0) return;
    const amt = partner.pendingSettlement;
    setPartners((prev) =>
      prev.map((p) =>
        p.id === partner.id
          ? { ...p, withdrawnYtd: p.withdrawnYtd + amt, pendingSettlement: 0 }
          : p
      )
    );
    setDistributions((prev) =>
      prev.map((d) =>
        d.partnerId === partner.id && d.status === 'Pending' ? { ...d, status: 'Settled' } : d
      )
    );
    setNotice(`Settled ${formatCurrency(amt, 0)} payout to ${partner.name}.`);
    window.setTimeout(() => setNotice(null), 3000);
  };

  const statementPartner = partners.find((p) => p.id === statementPartnerId) || partners[0];
  const partnerEntries = distributions.filter((d) => d.partnerId === statementPartner.id);
  const reservePct = Math.min(100, (WORKING_CAPITAL_RESERVE / TARGET_RESERVE_AMOUNT) * 100);

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <div role="status" className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0F766E] text-white text-[13px] font-medium shadow-md">
          <CheckCircle2 className="w-4 h-4" />
          {notice}
        </div>
      )}

      {/* KPI Strip */}
      <section className="glass-surface rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Distributable profit pool</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#0F766E] dark:text-[#7ccfd5] mt-2">
            {formatCurrency(POOL_DISTRIBUTABLE_PROFIT, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Total capital contributed</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#111e22] dark:text-white mt-2">
            {formatCurrency(totalCapital, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Withdrawn YTD</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#111e22] dark:text-white mt-2">
            {formatCurrency(totalWithdrawn, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Pending settlements</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#B45309] dark:text-[#F6B95E] mt-2">
            {formatCurrency(totalPending, 0)}
          </span>
        </div>
      </section>

      {/* Partner Profiles */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {partners.map((p) => {
          const entitlement = Math.round((POOL_DISTRIBUTABLE_PROFIT * p.ownershipPct) / 100);
          return (
            <section key={p.id} className="glass-surface rounded-[24px] p-5 flex flex-col justify-between gap-4">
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
                <div className="glass-subcard rounded-xl p-3">
                  <div className="text-[#6d8288]">Profit entitlement</div>
                  <div className="font-semibold tabular-nums text-[#0F766E] dark:text-[#7ccfd5] mt-0.5">
                    {formatCurrency(entitlement, 0)}
                  </div>
                </div>
                <div className="glass-subcard rounded-xl p-3">
                  <div className="text-[#6d8288]">Capital contributed</div>
                  <div className="font-semibold tabular-nums text-[#111e22] dark:text-white mt-0.5">
                    {formatCurrency(p.capitalContributed, 0)}
                  </div>
                </div>
                <div className="glass-subcard rounded-xl p-3">
                  <div className="text-[#6d8288]">Withdrawals YTD</div>
                  <div className="font-semibold tabular-nums text-[#111e22] dark:text-white mt-0.5">
                    {formatCurrency(p.withdrawnYtd, 0)}
                  </div>
                </div>
                <div className="glass-subcard rounded-xl p-3">
                  <div className="text-[#6d8288]">Pending payout</div>
                  <div className={`font-semibold tabular-nums mt-0.5 ${p.pendingSettlement > 0 ? 'text-[#B45309] dark:text-[#F6B95E]' : 'text-[#0F766E] dark:text-[#45D1C2]'}`}>
                    {formatCurrency(p.pendingSettlement, 0)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setStatementPartnerId(p.id)}
                  className="flex-1 h-9 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] text-[12.5px] font-semibold text-[#111e22] dark:text-white cursor-pointer"
                >
                  View Statement
                </button>
                {p.pendingSettlement > 0 && (
                  <button
                    type="button"
                    onClick={() => handleSettle(p)}
                    className="flex-1 h-9 rounded-xl bg-[#0F766E] hover:bg-[#0c605a] text-white text-[12.5px] font-semibold cursor-pointer"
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
        <section className="xl:col-span-2 glass-surface rounded-[24px] p-5 flex flex-col gap-3">
          <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
            Working capital reserve
          </h3>
          <div className="text-[28px] font-semibold tabular-nums text-[#0F766E] dark:text-[#7ccfd5]">
            {formatCurrency(WORKING_CAPITAL_RESERVE, 0)}
          </div>
          <div className="h-3 rounded-full bg-black/[0.06] dark:bg-white/10 overflow-hidden">
            <div className="h-full rounded-full bg-[#0F766E]" style={{ width: `${reservePct}%` }} />
          </div>
          <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
            {reservePct.toFixed(0)}% of {formatCurrency(TARGET_RESERVE_AMOUNT, 0)} operating reserve target retained prior to partner distribution.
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

        <section className="xl:col-span-3 glass-surface rounded-[24px] p-5 overflow-x-auto reditus-scroll">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#0F766E]" />
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                Partner-wise statement · {statementPartner.name}
              </h3>
            </div>
            <select
              value={statementPartnerId}
              aria-label="Select partner statement"
              onChange={(e) => setStatementPartnerId(e.target.value)}
              className="h-8 px-2.5 rounded-lg bg-white/85 dark:bg-white/10 border border-black/10 dark:border-white/15 text-[12px] text-[#111e22] dark:text-white"
            >
              {partners.map((p) => (
                <option key={p.id} value={p.id} className="bg-white text-[#171B1E] dark:bg-[#1a2428] dark:text-white">{p.name}</option>
              ))}
            </select>
          </div>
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
        </section>
      </div>
    </div>
  );
};
