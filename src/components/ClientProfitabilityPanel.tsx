import React, { useMemo, useState } from 'react';
import { Building2, Layers } from 'lucide-react';
import { ClientRecord } from '../data/clientsData';
import { BillingInvoice, computeInvoiceTotals } from '../data/billingData';
import { ExpenseRecord } from '../data/expensesData';
import { INITIAL_INFRA_ITEMS } from '../data/infraData';
import { ProjectRecord } from '../data/projectsData';
import { formatCompactINR, formatCurrency } from '../data/financeData';

interface ClientProfitabilityPanelProps {
  clients: ClientRecord[];
  billingInvoices: BillingInvoice[];
  expenses: ExpenseRecord[];
  projects: ProjectRecord[];
}

export const ClientProfitabilityPanel: React.FC<ClientProfitabilityPanelProps> = ({
  clients,
  billingInvoices,
  expenses,
  projects,
}) => {
  const [sortBy, setSortBy] = useState<'collected' | 'margin'>('collected');

  const clientRows = useMemo(() => {
    const names = new Set<string>(clients.map((c) => c.name));
    for (const inv of billingInvoices) if (inv.client) names.add(inv.client);
    for (const prj of projects) if (prj.client) names.add(prj.client);

    const rows = Array.from(names).map((name) => {
      const lower = name.toLowerCase();
      const matchingInvs = billingInvoices.filter(
        (i) => i.client.toLowerCase() === lower && i.status !== 'Draft'
      );
      const billed = matchingInvs.reduce((s, i) => s + computeInvoiceTotals(i).total, 0);
      const collected = matchingInvs.reduce((s, i) => s + i.paidAmount, 0);

      const directInfra = INITIAL_INFRA_ITEMS.filter(
        (it) =>
          it.status !== 'Cancelled' &&
          it.clientAllocated &&
          it.clientAllocated.toLowerCase() === lower
      ).reduce((s, it) => s + it.monthlyCost, 0);

      const projectDirect = projects
        .filter((p) => p.client.toLowerCase() === lower)
        .reduce((s, p) => s + p.expenses.reduce((es, e) => es + e.amount, 0), 0);

      const allocatedVendor = expenses
        .filter(
          (e) =>
            e.status !== 'Rejected' &&
            e.client &&
            e.client.toLowerCase() === lower
        )
        .reduce((s, e) => s + e.amount, 0);

      const totalDirectCost = directInfra + projectDirect + allocatedVendor;
      const baseRevenue = collected > 0 ? collected : billed;
      const netContribution = baseRevenue - totalDirectCost;
      const marginPct = baseRevenue > 0 ? (netContribution / baseRevenue) * 100 : 0;

      return {
        name,
        billed,
        collected,
        directInfra,
        vendorAndProject: projectDirect + allocatedVendor,
        totalDirectCost,
        netContribution,
        marginPct,
      };
    });

    return rows
      .filter((r) => r.billed > 0 || r.collected > 0 || r.totalDirectCost > 0)
      .sort((a, b) =>
        sortBy === 'margin'
          ? b.marginPct - a.marginPct || b.collected - a.collected
          : b.collected - a.collected || b.billed - a.billed || b.netContribution - a.netContribution
      );
  }, [billingInvoices, clients, expenses, projects, sortBy]);

  const projectRows = useMemo(
    () =>
      projects.map((p) => {
        const directExp = p.expenses.reduce((s, e) => s + e.amount, 0);
        const infraExp = INITIAL_INFRA_ITEMS.filter(
          (it) =>
            it.status !== 'Cancelled' &&
            it.clientAllocated &&
            it.clientAllocated.toLowerCase() === p.client.toLowerCase()
        ).reduce((s, it) => s + it.monthlyCost, 0);
        const allocatedExp = expenses
          .filter(
            (e) =>
              e.status !== 'Rejected' &&
              e.client &&
              e.client.toLowerCase() === p.client.toLowerCase()
          )
          .reduce((s, e) => s + e.amount, 0);
        const totalCost = directExp + infraExp + allocatedExp;
        const net = p.billedAmount - totalCost;
        const marginPct = p.billedAmount > 0 ? (net / p.billedAmount) * 100 : 0;
        const doneMs = p.milestones.filter((m) => m.done).length;
        return {
          id: p.id,
          name: p.name,
          client: p.client,
          billed: p.billedAmount,
          totalCost,
          net,
          marginPct,
          doneMs,
          totalMs: p.milestones.length,
        };
      })
        .sort((a, b) =>
          sortBy === 'margin'
            ? b.marginPct - a.marginPct || b.billed - a.billed
            : b.billed - a.billed || b.net - a.net
        ),
    [expenses, projects, sortBy]
  );

  const totals = useMemo(() => {
    const collected = clientRows.reduce((s, r) => s + r.collected, 0);
    const cost = clientRows.reduce((s, r) => s + r.totalDirectCost, 0);
    const net = collected - cost;
    const margin = collected > 0 ? (net / collected) * 100 : 0;
    return { collected, cost, net, margin };
  }, [clientRows]);

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold text-[#111e22] dark:text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#0F766E] dark:text-[#45D1C2]" />
            Client & project profitability
          </h2>
          <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5">
            Live revenue collected compared against direct cloud/AI API costs and vendor expenses allocated per client.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-full bg-black/[0.05] dark:bg-white/[0.07]">
          <button
            type="button"
            onClick={() => setSortBy('collected')}
            className={`px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer ${
              sortBy === 'collected' ? 'bg-[#0F766E] text-white' : 'text-[#42585e] dark:text-[#b4c6ca]'
            }`}
          >
            By Collected
          </button>
          <button
            type="button"
            onClick={() => setSortBy('margin')}
            className={`px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer ${
              sortBy === 'margin' ? 'bg-[#0F766E] text-white' : 'text-[#42585e] dark:text-[#b4c6ca]'
            }`}
          >
            By Margin
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section className="glass-panel rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
        <div className="p-5 flex flex-col gap-1">
          <span className="text-[12.5px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Total collected</span>
          <span className="text-[24px] font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2]">
            {formatCompactINR(totals.collected)}
          </span>
        </div>
        <div className="p-5 flex flex-col gap-1">
          <span className="text-[12.5px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Direct cloud & vendor costs</span>
          <span className="text-[24px] font-semibold tabular-nums text-[#B45309] dark:text-[#F6B95E]">
            {formatCompactINR(totals.cost)}
          </span>
        </div>
        <div className="p-5 flex flex-col gap-1">
          <span className="text-[12.5px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Net client contribution</span>
          <span className="text-[24px] font-semibold tabular-nums text-[#111e22] dark:text-white">
            {formatCompactINR(totals.net)}
          </span>
        </div>
        <div className="p-5 flex flex-col gap-1">
          <span className="text-[12.5px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Blended gross margin</span>
          <span className="text-[24px] font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2]">
            {totals.margin.toFixed(1)}%
          </span>
        </div>
      </section>

      {/* Client Table */}
      <section className="glass-panel rounded-[24px] p-5 lg:p-6">
        <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white mb-3">
          By client account
        </h3>
        <div className="overflow-x-auto reditus-scroll">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
              <th className="pb-2.5 pr-3">Client</th>
              <th className="pb-2.5 pr-3 text-right">Billed</th>
              <th className="pb-2.5 pr-3 text-right">Collected</th>
              <th className="pb-2.5 pr-3 text-right">Infrastructure</th>
              <th className="pb-2.5 pr-3 text-right">Vendor / Project</th>
              <th className="pb-2.5 pr-3 text-right">Net Profit</th>
              <th className="pb-2.5 text-right">Margin</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
            {clientRows.map((row) => (
              <tr key={row.name} className="hover:bg-white/35 dark:hover:bg-white/[0.03]">
                <td className="py-3 pr-3 font-semibold text-[#111e22] dark:text-white">
                  {row.name}
                </td>
                <td className="py-3 pr-3 text-right tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                  {formatCurrency(row.billed, 0)}
                </td>
                <td className="py-3 pr-3 text-right tabular-nums font-semibold text-[#0F766E] dark:text-[#45D1C2]">
                  {formatCurrency(row.collected, 0)}
                </td>
                <td className="py-3 pr-3 text-right tabular-nums text-[#B45309] dark:text-[#F6B95E]">
                  {formatCurrency(row.directInfra, 0)}
                </td>
                <td className="py-3 pr-3 text-right tabular-nums text-[#B45309] dark:text-[#F6B95E]">
                  {formatCurrency(row.vendorAndProject, 0)}
                </td>
                <td className="py-3 pr-3 text-right tabular-nums font-semibold text-[#111e22] dark:text-white">
                  {formatCurrency(row.netContribution, 0)}
                </td>
                <td className="py-3 text-right tabular-nums">
                  <span
                    className={`font-semibold ${
                      row.marginPct >= 50
                        ? 'text-[#0F766E] dark:text-[#45D1C2]'
                        : 'text-[#B45309] dark:text-[#F6B95E]'
                    }`}
                  >
                    {row.marginPct.toFixed(1)}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>

      {/* Project Table */}
      <section className="glass-panel rounded-[24px] p-5 lg:p-6">
        <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white flex items-center gap-2 mb-3">
          <Layers className="w-4 h-4 text-[#0F766E] dark:text-[#45D1C2]" />
          By active build / project
        </h3>
        <div className="overflow-x-auto reditus-scroll">
        <table className="w-full text-left border-collapse min-w-[660px]">
          <thead>
            <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
              <th className="pb-2.5 pr-3">Project</th>
              <th className="pb-2.5 pr-3">Client</th>
              <th className="pb-2.5 pr-3 text-right">Billed</th>
              <th className="pb-2.5 pr-3 text-right">Direct Costs</th>
              <th className="pb-2.5 pr-3 text-right">Net Contribution</th>
              <th className="pb-2.5 text-right">Margin</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
            {projectRows.map((p) => (
              <tr key={p.id} className="hover:bg-white/35 dark:hover:bg-white/[0.03]">
                <td className="py-3 pr-3">
                  <div className="font-semibold text-[#111e22] dark:text-white">{p.name}</div>
                  <div className="text-[11px] text-[#6d8288] tabular-nums">
                    {p.doneMs}/{p.totalMs} milestones complete
                  </div>
                </td>
                <td className="py-3 pr-3 text-[#52686e] dark:text-[#b4c6ca]">{p.client}</td>
                <td className="py-3 pr-3 text-right tabular-nums font-semibold text-[#111e22] dark:text-white">
                  {formatCurrency(p.billed, 0)}
                </td>
                <td className="py-3 pr-3 text-right tabular-nums text-[#B45309] dark:text-[#F6B95E]">
                  {formatCurrency(p.totalCost, 0)}
                </td>
                <td
                  className={`py-3 pr-3 text-right tabular-nums font-semibold ${
                    p.net >= 0
                      ? 'text-[#0F766E] dark:text-[#45D1C2]'
                      : 'text-[#B45309] dark:text-[#F6B95E]'
                  }`}
                >
                  {formatCurrency(p.net, 0)}
                </td>
                <td
                  className={`py-3 text-right tabular-nums font-semibold ${
                    p.marginPct >= 40
                      ? 'text-[#0F766E] dark:text-[#45D1C2]'
                      : 'text-[#B45309] dark:text-[#F6B95E]'
                  }`}
                >
                  {p.marginPct.toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>
    </div>
  );
};
