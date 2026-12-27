import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  Cpu,
  CheckCircle2,
  Wallet,
  Activity,
  Server,
  Users,
  Building2,
  FileSpreadsheet,
} from 'lucide-react';
import {
  MONTHLY_COMPARISON,
  REVENUE_BREAKDOWN,
  EXPENSE_BREAKDOWN,
  formatCurrency,
  formatCompactINR,
} from '../data/financeData';
import { INITIAL_PROJECTS, PROJECT_STATUS_STYLES } from '../data/projectsData';
import { INITIAL_INFRA_ITEMS } from '../data/infraData';
import { INITIAL_CLIENTS, CLIENT_STATUS_STYLES } from '../data/clientsData';
import {
  INITIAL_BILLING_INVOICES,
  STATUS_PILL_STYLES,
  computeInvoiceTotals,
} from '../data/billingData';
import {
  INITIAL_PAYMENTS,
  RECEIVABLE_AGING_BUCKETS,
  TOTAL_BILLED_FOR_COLLECTION,
} from '../data/paymentsData';
import { RangeBandChart, type RangeBandPoint } from './ui/range-band-chart';
import { ClientProfitabilityPanel } from './ClientProfitabilityPanel';
import { MonthlyFounderPackModal, type FounderPackData } from './MonthlyFounderPackModal';
import type { ClientRecord } from '../data/clientsData';
import type { BillingInvoice } from '../data/billingData';
import type { ExpenseRecord } from '../data/expensesData';
import type { ProjectRecord } from '../data/projectsData';
import type { PaymentRecord } from '../data/paymentsData';
import type { InfraItem } from '../data/infraData';

const MONTHLY_REVENUE_TOTAL = 1845000;
const MONTHLY_EXPENSE_TOTAL = 982000;
const TEAL_RAMP = ['#0F766E', '#2A9D8F', '#5BBAB4', '#9AD8D4'];

type AnalyticsTab = 'overview' | 'profitability';

interface AnalyticsViewProps {
  clients?: ClientRecord[];
  billingInvoices?: BillingInvoice[];
  expenses?: ExpenseRecord[];
  projects?: ProjectRecord[];
  payments?: PaymentRecord[];
  infraItems?: InfraItem[];
  founderPackData?: FounderPackData;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  clients = INITIAL_CLIENTS,
  billingInvoices = INITIAL_BILLING_INVOICES,
  expenses = [],
  projects = INITIAL_PROJECTS,
  payments = INITIAL_PAYMENTS,
  infraItems = INITIAL_INFRA_ITEMS,
  founderPackData,
}) => {
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('overview');
  const [clientSort, setClientSort] = useState<'revenue' | 'margin'>('revenue');
  const [deliveryFilter, setDeliveryFilter] = useState<'all' | 'active'>('all');
  const [founderPackOpen, setFounderPackOpen] = useState(false);

  const liveRevTotal = useMemo(() => {
    const sum = billingInvoices
      .filter((inv) => inv.status !== 'Draft')
      .reduce((s, inv) => s + computeInvoiceTotals(inv).total, 0);
    return sum > 0 ? sum : MONTHLY_REVENUE_TOTAL;
  }, [billingInvoices]);

  const liveExpTotal = useMemo(() => {
    if (expenses.length === 0) return MONTHLY_EXPENSE_TOTAL;
    return expenses
      .filter((e) => e.status !== 'Rejected')
      .reduce((s, e) => s + e.amount, 0);
  }, [expenses]);

  const netProfit = Math.max(0, liveRevTotal - liveExpTotal);
  const marginPct = liveRevTotal > 0 ? ((netProfit / liveRevTotal) * 100).toFixed(1) : '0.0';

  // Client portfolio profitability, receivables & renewals from live client records
  const clientPortfolio = useMemo(() => {
    const rows = clients.map((c) => {
      const profit = c.totalRevenueYtd - c.deliveryCostYtd;
      const margin = c.totalRevenueYtd > 0 ? (profit / c.totalRevenueYtd) * 100 : 0;
      const renewalLabel = new Date(`${c.renewalDate}T00:00:00Z`).toLocaleDateString('en-IN', {
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      });
      return {
        id: c.id,
        name: c.name,
        status: c.status,
        billingCycle: c.billingCycle,
        retainer: c.retainerValue,
        revenue: c.totalRevenueYtd,
        cost: c.deliveryCostYtd,
        profit,
        margin,
        outstanding: c.outstandingBalance,
        renewalLabel,
      };
    });
    const totalRev = rows.reduce((s, r) => s + r.revenue, 0);
    const totalCost = rows.reduce((s, r) => s + r.cost, 0);
    const totalProfit = totalRev - totalCost;
    const avgMargin = totalRev > 0 ? ((totalProfit / totalRev) * 100).toFixed(1) : '0.0';
    const totalOutstanding = rows.reduce((s, r) => s + r.outstanding, 0);
    const totalRetainer = rows.reduce((s, r) => s + r.retainer, 0);
    const maxRev = Math.max(...rows.map((r) => r.revenue), 1);
    const atRiskRev = rows.filter((r) => r.status === 'At Risk').reduce((s, r) => s + r.revenue, 0);
    return { rows, totalRev, totalProfit, avgMargin, totalOutstanding, totalRetainer, maxRev, atRiskRev };
  }, [clients]);

  const sortedClients = useMemo(
    () =>
      [...clientPortfolio.rows].sort((a, b) =>
        clientSort === 'margin'
          ? b.margin - a.margin || b.revenue - a.revenue
          : b.revenue - a.revenue || b.margin - a.margin
      ),
    [clientPortfolio.rows, clientSort]
  );

  // 6-month revenue vs expenses band chart series
  const monthlyBandData = useMemo<RangeBandPoint[]>(
    () =>
      MONTHLY_COMPARISON.map((m) => ({
        label: m.month,
        fullLabel: `${m.month} 2026`,
        high: m.income,
        low: m.expense,
      })),
    []
  );

  const monthlyTotals = useMemo(() => {
    const rev = MONTHLY_COMPARISON.reduce((s, m) => s + m.income, 0);
    const exp = MONTHLY_COMPARISON.reduce((s, m) => s + m.expense, 0);
    const net = rev - exp;
    const pct = rev > 0 ? ((net / rev) * 100).toFixed(1) : '0.0';
    return { rev, exp, net, pct };
  }, []);

  // Collections & receivable aging health from live billing & payments records
  const receivablesSummary = useMemo(() => {
    const unpaidInvoices = billingInvoices.filter(
      (inv) => inv.status !== 'Paid' && inv.status !== 'Draft'
    );
    const totalAging = unpaidInvoices.reduce((s, inv) => {
      const balance = Math.max(0, computeInvoiceTotals(inv).total - inv.paidAmount);
      return s + balance;
    }, 0);
    const overdueAmount = unpaidInvoices
      .filter((inv) => inv.status === 'Overdue')
      .reduce((s, inv) => s + Math.max(0, computeInvoiceTotals(inv).total - inv.paidAmount), 0);
    const collectedMtd = payments
      .filter((p) => p.direction === 'Incoming')
      .reduce((s, p) => s + p.amount, 0);
    const totalBilled = billingInvoices
      .filter((inv) => inv.status !== 'Draft')
      .reduce((s, inv) => s + computeInvoiceTotals(inv).total, 0);
    const denom = totalBilled > 0 ? totalBilled : TOTAL_BILLED_FOR_COLLECTION;
    const collectionRate = denom > 0 ? Math.min(100, Math.round((collectedMtd / denom) * 100)) : 0;
    const openInvoices = unpaidInvoices
      .map((inv) => {
        const { total } = computeInvoiceTotals(inv);
        const balance = Math.max(0, total - inv.paidAmount);
        return {
          id: inv.id,
          number: inv.number,
          client: inv.client,
          status: inv.status,
          dueDate: new Date(`${inv.dueDate}T00:00:00Z`).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            timeZone: 'UTC',
          }),
          balance,
        };
      })
      .sort((a, b) => {
        const order = { Overdue: 0, 'Partially paid': 1, Sent: 2, Paid: 3, Draft: 4 };
        return order[a.status] - order[b.status] || b.balance - a.balance;
      })
      .slice(0, 3);
    return { totalAging, overdueAmount, collectedMtd, collectionRate, openInvoices };
  }, [billingInvoices, payments]);

  // Project profitability metrics from real projects data
  const projectMetrics = useMemo(() => {
    return projects.map((prj) => {
      const laborCost = prj.resources.reduce(
        (sum, r) => sum + (r.billableHours + r.nonBillableHours) * r.hourlyRate,
        0
      );
      const expenseCost = prj.expenses.reduce((sum, e) => sum + e.amount, 0);
      const totalCost = laborCost + expenseCost;
      const profit = prj.billedAmount - totalCost;
      const margin = prj.billedAmount > 0 ? (profit / prj.billedAmount) * 100 : 0;
      const doneMilestones = prj.milestones.filter((m) => m.done).length;
      return {
        id: prj.id,
        name: prj.name,
        client: prj.client,
        status: prj.status,
        budget: prj.budget,
        billed: prj.billedAmount,
        cost: totalCost,
        profit,
        margin,
        doneMilestones,
        totalMilestones: prj.milestones.length,
      };
    });
  }, [projects]);

  // AI & Cloud Infrastructure cost recovery breakdown
  const infraSummary = useMemo(() => {
    const activeItems = infraItems.filter((it) => it.status !== 'Cancelled');
    const totalMonthly = activeItems.reduce((sum, it) => sum + it.monthlyCost, 0);
    const recovered = activeItems.reduce(
      (sum, it) => sum + Math.round((it.monthlyCost * it.recoverablePct) / 100),
      0
    );
    const internalBurn = Math.max(0, totalMonthly - recovered);
    const recoveryPct = totalMonthly > 0 ? Math.round((recovered / totalMonthly) * 100) : 0;
    const topItems = [...activeItems]
      .sort((a, b) => b.monthlyCost - a.monthlyCost)
      .slice(0, 5);
    return { totalMonthly, recovered, internalBurn, recoveryPct, topItems };
  }, [infraItems]);

  // Team delivery progress aggregated across project tasks (no hourly billing)
  const teamDelivery = useMemo(() => {
    const map = new Map<
      string,
      { name: string; role: string; doneTasks: number; totalTasks: number; activeProjects: number }
    >();
    for (const prj of projects) {
      for (const r of prj.resources) {
        const existing = map.get(r.name);
        if (existing) {
          existing.activeProjects += 1;
        } else {
          map.set(r.name, {
            name: r.name,
            role: r.role,
            doneTasks: 0,
            totalTasks: 0,
            activeProjects: 1,
          });
        }
      }
      for (const t of prj.tasks) {
        const existing = map.get(t.assignee);
        if (existing) {
          existing.totalTasks += 1;
          if (t.status === 'Done') existing.doneTasks += 1;
        } else {
          map.set(t.assignee, {
            name: t.assignee,
            role: 'Founder',
            doneTasks: t.status === 'Done' ? 1 : 0,
            totalTasks: 1,
            activeProjects: 1,
          });
        }
      }
    }
    return Array.from(map.values())
      .map((member) => ({
        ...member,
        rate: member.totalTasks > 0 ? Math.round((member.doneTasks / member.totalTasks) * 100) : 0,
      }))
      .sort((a, b) => b.totalTasks - a.totalTasks);
  }, [projects]);

  const displayedTeam =
    deliveryFilter === 'active'
      ? teamDelivery.filter((m) => m.doneTasks < m.totalTasks)
      : teamDelivery;

  const milestoneProgress = useMemo(() => {
    const allMilestones = projects.flatMap((p) => p.milestones);
    const done = allMilestones.filter((m) => m.done).length;
    const total = allMilestones.length;
    return {
      done,
      total,
      pct: total > 0 ? ((done / total) * 100).toFixed(1) : '0.0',
    };
  }, [projects]);

  const kpiCards = [
    {
      label: 'Recurring MRR & Retainers',
      value: formatCompactINR(clientPortfolio.totalRetainer || 1420000),
      delta: '+11.4%',
      sub: 'AI automation & dev pods',
      tone: 'teal' as const,
      icon: TrendingUp,
    },
    {
      label: 'Operating Margin',
      value: `${marginPct}%`,
      delta: '+2.9 pts',
      sub: `${formatCompactINR(netProfit)} net this month`,
      tone: 'teal' as const,
      icon: Activity,
    },
    {
      label: 'Milestone Progress',
      value: `${milestoneProgress.pct}%`,
      delta: `${milestoneProgress.done}/${milestoneProgress.total}`,
      sub: `${teamDelivery.length} core team members`,
      tone: 'teal' as const,
      icon: CheckCircle2,
    },
    {
      label: 'Infrastructure',
      value: formatCompactINR(infraSummary.totalMonthly),
      delta: `${infraSummary.recoveryPct}% recovered`,
      sub: `${formatCompactINR(infraSummary.internalBurn)} net internal burn`,
      tone: 'amber' as const,
      icon: Cpu,
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Sub-navigation & Founder Pack Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-black/[0.04] dark:bg-white/[0.06] overflow-x-auto">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'profitability', label: 'Client Profitability' },
            ] as { id: AnalyticsTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === t.id
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'text-[#42585e] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {founderPackData && (
          <button
            type="button"
            onClick={() => setFounderPackOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[12.5px] font-medium whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Monthly Founder Pack
          </button>
        )}
      </div>

      {activeTab === 'profitability' && (
        <ClientProfitabilityPanel
          clients={clients}
          billingInvoices={billingInvoices}
          expenses={expenses}
          projects={projects}
        />
      )}

      {activeTab === 'overview' && (
      <>
      {/* Row 1: Executive KPI Strip */}
      <section
        aria-label="Analytics key metrics"
        className="glass-panel rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.07] overflow-hidden"
      >
        {kpiCards.map((item) => {
          const Icon = item.icon;
          const isAmber = item.tone === 'amber';
          return (
            <div key={item.label} className="p-5 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
                  {item.label}
                </span>
                <span
                  className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 ${
                    isAmber
                      ? 'bg-[#D97706] text-white shadow-[0_6px_14px_-5px_rgba(217,119,6,0.5)]'
                      : 'bg-[#0F766E] text-white shadow-[0_6px_14px_-5px_rgba(15,118,110,0.5)]'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={2.1} />
                </span>
              </div>
              <div>
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <span className="text-[26px] font-semibold tracking-[-0.03em] text-[#111e22] dark:text-white tabular-nums leading-none">
                    {item.value}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                      isAmber
                        ? 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]'
                        : 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]'
                    }`}
                  >
                    {item.delta}
                  </span>
                </div>
                <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-1.5">{item.sub}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Row 2: 6-Month Revenue vs Expenses + Revenue Streams & Cost Centers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* 6-Month Revenue vs Expenses Band Chart */}
        <section className="lg:col-span-2 flex flex-col">
          <RangeBandChart
            data={monthlyBandData}
            title="6-month revenue vs expenses"
            caption="Monthly inflows, operating burn & net profit spread"
            highLabel="Revenue"
            lowLabel="Expenses"
            yAxisLabel="Monthly Amount (₹)"
            formatValue={(n) => formatCurrency(n, 0)}
            footer={
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
                <span>
                  6-month total:{' '}
                  <strong className="text-[#0F766E] dark:text-[#45D1C2]">
                    {formatCompactINR(monthlyTotals.rev)}
                  </strong>{' '}
                  in ·{' '}
                  <strong className="text-[#B45309] dark:text-[#F6B95E]">
                    {formatCompactINR(monthlyTotals.exp)}
                  </strong>{' '}
                  out
                </span>
                <span className="font-semibold text-[#111e22] dark:text-white">
                  Net {formatCompactINR(monthlyTotals.net)} · {monthlyTotals.pct}% margin
                </span>
              </div>
            }
          />
        </section>

        {/* Revenue & Expense Share Explorer */}
        <section className="glass-panel rounded-[24px] p-6 flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white mb-4">
              Revenue streams
            </h2>
            <div className="flex flex-col gap-3">
              {REVENUE_BREAKDOWN.map((slice, idx) => (
                <div key={slice.id} className="flex flex-col gap-1">
                  <div className="flex items-baseline justify-between text-[13px]">
                    <span className="font-medium text-[#1b2f35] dark:text-[#e6eff1]">
                      {slice.category}
                    </span>
                    <span className="font-semibold text-[#111e22] dark:text-white tabular-nums">
                      {formatCompactINR(slice.amount)} · {slice.percent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-black/[0.06] dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-300"
                      style={{
                        width: `${slice.percent}%`,
                        backgroundColor: TEAL_RAMP[idx] || '#2A9D8F',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08]">
            <h3 className="text-[15px] font-semibold text-[#111e22] dark:text-white mb-3">
              Top cost centers
            </h3>
            <div className="flex flex-col gap-2.5">
              {EXPENSE_BREAKDOWN.map((slice) => (
                <div key={slice.id} className="flex items-center justify-between text-[12.5px]">
                  <span className="text-[#52686e] dark:text-[#b4c6ca]">{slice.category}</span>
                  <span className="font-semibold text-[#111e22] dark:text-white tabular-nums">
                    {formatCompactINR(slice.amount)} ({slice.percent}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Row 3: Client Account Profitability + Radial Service Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 glass-panel rounded-[24px] p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#0F766E] dark:text-[#45D1C2]" />
                  Client profitability
                </h2>
                <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5 tabular-nums">
                  YTD historical account revenue vs delivery cost ·{' '}
                  {clientPortfolio.avgMargin}% blended margin
                </p>
              </div>
              <div className="inline-flex items-center p-1 rounded-full bg-black/[0.05] dark:bg-white/[0.07] border border-black/[0.06] dark:border-white/[0.1] w-fit shrink-0">
                <button
                  type="button"
                  onClick={() => setClientSort('revenue')}
                  className={`px-3 py-1 rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    clientSort === 'revenue'
                      ? 'bg-[#0F766E] dark:bg-[#2A9D8F] text-white dark:text-[#051415] shadow-sm'
                      : 'text-[#4f656b] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
                  }`}
                >
                  By Revenue
                </button>
                <button
                  type="button"
                  onClick={() => setClientSort('margin')}
                  className={`px-3 py-1 rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    clientSort === 'margin'
                      ? 'bg-[#0F766E] dark:bg-[#2A9D8F] text-white dark:text-[#051415] shadow-sm'
                      : 'text-[#4f656b] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
                  }`}
                >
                  By Margin
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {sortedClients.map((client) => {
                const profitW = (client.profit / clientPortfolio.maxRev) * 100;
                const costW = (client.cost / clientPortfolio.maxRev) * 100;
                const strongMargin = client.margin >= 45;
                return (
                  <div
                    key={client.id}
                    className="glass-inner rounded-[15px] px-4 py-3 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[13.5px] font-semibold text-[#111e22] dark:text-white truncate">
                            {client.name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${CLIENT_STATUS_STYLES[client.status]}`}
                          >
                            {client.status}
                          </span>
                        </div>
                        <p className="text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5 tabular-nums">
                          {client.billingCycle} · Renewal {client.renewalLabel}
                        </p>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <div className="text-[14px] font-semibold text-[#111e22] dark:text-white">
                          {formatCompactINR(client.revenue)}
                        </div>
                        <div
                          className={`text-[11px] font-semibold ${
                            strongMargin
                              ? 'text-[#0F766E] dark:text-[#45D1C2]'
                              : 'text-[#B45309] dark:text-[#F6B95E]'
                          }`}
                        >
                          {client.margin.toFixed(1)}% margin
                        </div>
                      </div>
                    </div>

                    <div className="h-2 w-full rounded-full bg-black/[0.05] dark:bg-white/[0.08] overflow-hidden flex gap-px">
                      <div
                        className="h-full bg-[#0F766E] dark:bg-[#2A9D8F] transition-[width] duration-300"
                        style={{ width: `${Math.max(4, profitW)}%` }}
                        title={`Gross profit: ${formatCompactINR(client.profit)}`}
                      />
                      <div
                        className="h-full bg-[#D97706]/80 dark:bg-[#F6B95E]/85 transition-[width] duration-300"
                        style={{ width: `${Math.max(4, costW)}%` }}
                        title={`Delivery cost: ${formatCompactINR(client.cost)}`}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
                      <span>
                        Profit {formatCompactINR(client.profit)} · Cost {formatCompactINR(client.cost)}
                      </span>
                      {client.outstanding > 0 ? (
                        <span className="font-semibold text-[#B45309] dark:text-[#F6B95E]">
                          Due {formatCompactINR(client.outstanding)}
                        </span>
                      ) : (
                        <span className="font-medium text-[#0F766E] dark:text-[#45D1C2]">
                          Paid up
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#0F766E] dark:bg-[#2A9D8F]" />
                Profit
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#D97706] dark:bg-[#F6B95E]" />
                Delivery cost
              </span>
            </div>
            <span>
              YTD total:{' '}
              <strong className="text-[#111e22] dark:text-white">
                {formatCompactINR(clientPortfolio.totalRev)}
              </strong>{' '}
              · Due:{' '}
              <strong className="text-[#B45309] dark:text-[#F6B95E]">
                {formatCompactINR(clientPortfolio.totalOutstanding)}
              </strong>
            </span>
          </div>
        </section>

        <section className="lg:col-span-5 glass-panel rounded-[24px] p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white">
                  Receivables & collections
                </h2>
                <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5">
                  Invoice aging, overdue risk & cash collection rate
                </p>
              </div>
              <Wallet className="w-4 h-4 text-[#0F766E] dark:text-[#45D1C2] shrink-0 mt-1" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="glass-inner rounded-[14px] p-3">
                <div className="text-[11px] font-medium text-[#5e7379] dark:text-[#9cb2b7]">
                  Collected (MTD)
                </div>
                <div className="text-[18px] font-semibold text-[#0F766E] dark:text-[#45D1C2] tabular-nums mt-0.5">
                  {formatCompactINR(receivablesSummary.collectedMtd)}
                </div>
                <div className="text-[10.5px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums mt-0.5">
                  {receivablesSummary.collectionRate}% of billed
                </div>
              </div>
              <div className="glass-inner rounded-[14px] p-3">
                <div className="text-[11px] font-medium text-[#5e7379] dark:text-[#9cb2b7]">
                  Overdue balance
                </div>
                <div className="text-[18px] font-semibold text-[#B45309] dark:text-[#F6B95E] tabular-nums mt-0.5">
                  {formatCompactINR(receivablesSummary.overdueAmount)}
                </div>
                <div className="text-[10.5px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums mt-0.5">
                  Across 3 aging tiers
                </div>
              </div>
            </div>

            {/* Segmented aging composition bar */}
            <div className="flex flex-col gap-2">
              <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-black/[0.05] dark:bg-white/[0.08]">
                {RECEIVABLE_AGING_BUCKETS.map((bucket) => {
                  const pct =
                    receivablesSummary.totalAging > 0
                      ? (bucket.amount / receivablesSummary.totalAging) * 100
                      : 0;
                  return (
                    <div
                      key={bucket.id}
                      className="h-full first:rounded-l-full last:rounded-r-full transition-[width] duration-300"
                      style={{ width: `${pct}%`, backgroundColor: bucket.color }}
                      title={`${bucket.bucket}: ${formatCurrency(bucket.amount, 0)}`}
                    />
                  );
                })}
              </div>

              <div className="flex flex-col gap-2 mt-1">
                {RECEIVABLE_AGING_BUCKETS.map((bucket) => {
                  const pct =
                    receivablesSummary.totalAging > 0
                      ? Math.round((bucket.amount / receivablesSummary.totalAging) * 100)
                      : 0;
                  return (
                    <div
                      key={bucket.id}
                      className="flex items-center justify-between gap-3 text-[12.5px]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: bucket.color }}
                        />
                        <div className="min-w-0">
                          <span className="font-medium text-[#1b2f35] dark:text-[#e6eff1] block truncate">
                            {bucket.bucket}
                          </span>
                          <span className="text-[10.5px] text-[#5e7379] dark:text-[#9cb2b7] block truncate">
                            {bucket.sublabel} · {bucket.invoices}{' '}
                            {bucket.invoices === 1 ? 'invoice' : 'invoices'}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <div className="font-semibold text-[#111e22] dark:text-white">
                          {formatCompactINR(bucket.amount)}
                        </div>
                        <div className="text-[10.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                          {pct}%
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Open invoices requiring follow-up */}
            <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-col gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#5e7379] dark:text-[#9cb2b7]">
                Priority invoices to follow up
              </div>
              {receivablesSummary.openInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="glass-inner rounded-[12px] px-3 py-2 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[12.5px] font-semibold text-[#111e22] dark:text-white truncate">
                        {inv.client}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${STATUS_PILL_STYLES[inv.status]}`}
                      >
                        {inv.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
                      {inv.number} · Due {inv.dueDate}
                    </div>
                  </div>
                  <span className="text-[12.5px] font-semibold text-[#111e22] dark:text-white tabular-nums shrink-0">
                    {formatCompactINR(inv.balance)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-[12px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
            <span>Total open receivables</span>
            <span className="font-semibold text-[#111e22] dark:text-white">
              {formatCurrency(receivablesSummary.totalAging, 0)}
            </span>
          </div>
        </section>
      </div>

      {/* Row 4: Project Profitability & Margins + AI/Cloud Cost Recovery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 glass-panel rounded-[24px] p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white">
                Project profitability & margins
              </h2>
              <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5">
                Billed revenue vs engineering labor & direct AI/API costs
              </p>
            </div>
          </div>

          <div className="overflow-x-auto reditus-scroll">
          <div className="flex flex-col gap-3 min-w-[500px]">
            {projectMetrics.map((prj) => {
              const healthy = prj.margin >= 30;
              return (
                <div
                  key={prj.id}
                  className="glass-inner rounded-[16px] p-4 flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[14px] font-semibold text-[#111e22] dark:text-white">
                          {prj.name}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${PROJECT_STATUS_STYLES[prj.status]}`}
                        >
                          {prj.status}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5 tabular-nums">
                        {prj.client} · {prj.doneMilestones}/{prj.totalMilestones} milestones complete
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <span
                        className={`text-[15px] font-semibold ${
                          healthy
                            ? 'text-[#0F766E] dark:text-[#45D1C2]'
                            : 'text-[#B45309] dark:text-[#F6B95E]'
                        }`}
                      >
                        {prj.margin.toFixed(1)}%
                      </span>
                      <div className="text-[11px] text-[#5e7379] dark:text-[#9cb2b7]">margin</div>
                    </div>
                  </div>

                  <div className="h-2 w-full rounded-full bg-black/[0.06] dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-[width] duration-300 ${
                        healthy ? 'bg-[#0F766E] dark:bg-[#2A9D8F]' : 'bg-[#D97706] dark:bg-[#F6B95E]'
                      }`}
                      style={{ width: `${Math.max(8, Math.min(100, prj.margin))}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[12px] text-[#52686e] dark:text-[#b4c6ca] tabular-nums">
                    <span>
                      Billed: <strong className="text-[#111e22] dark:text-white">{formatCompactINR(prj.billed)}</strong>
                    </span>
                    <span>
                      Delivery cost: <strong className="text-[#111e22] dark:text-white">{formatCompactINR(prj.cost)}</strong>
                    </span>
                    <span>
                      Gross profit:{' '}
                      <strong
                        className={
                          healthy
                            ? 'text-[#0F766E] dark:text-[#45D1C2]'
                            : 'text-[#B45309] dark:text-[#F6B95E]'
                        }
                      >
                        {formatCompactINR(prj.profit)}
                      </strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          </div>
        </section>

        <section className="lg:col-span-5 glass-panel rounded-[24px] p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white">
                  AI & cloud cost recovery
                </h2>
                <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5">
                  Monthly pass-through vs internal burn
                </p>
              </div>
              <Server className="w-4 h-4 text-[#D97706] dark:text-[#F6B95E] shrink-0" />
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="glass-inner rounded-[14px] p-3">
                <div className="text-[11px] font-medium text-[#5e7379] dark:text-[#9cb2b7]">
                  Client-recovered
                </div>
                <div className="text-[18px] font-semibold text-[#0F766E] dark:text-[#45D1C2] tabular-nums mt-0.5">
                  {formatCompactINR(infraSummary.recovered)}
                </div>
              </div>
              <div className="glass-inner rounded-[14px] p-3">
                <div className="text-[11px] font-medium text-[#5e7379] dark:text-[#9cb2b7]">
                  Internal burn
                </div>
                <div className="text-[18px] font-semibold text-[#B45309] dark:text-[#F6B95E] tabular-nums mt-0.5">
                  {formatCompactINR(infraSummary.internalBurn)}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {infraSummary.topItems.map((it) => (
                <div key={it.id} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                    <span className="font-medium text-[#1b2f35] dark:text-[#e6eff1] truncate">
                      {it.name}
                    </span>
                    <span className="font-semibold text-[#111e22] dark:text-white tabular-nums shrink-0">
                      {formatCompactINR(it.monthlyCost)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#FEF3DF] dark:bg-[#2E200C] overflow-hidden flex">
                    <div
                      className="h-full bg-[#0F766E] dark:bg-[#2A9D8F]"
                      style={{ width: `${it.recoverablePct}%` }}
                      title={`${it.recoverablePct}% recovered from client`}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
                    <span>{it.category}</span>
                    <span>{it.recoverablePct}% billed to client</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-[12px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
            <span>Total monthly infra stack</span>
            <span className="font-semibold text-[#111e22] dark:text-white">
              {formatCurrency(infraSummary.totalMonthly, 0)}
            </span>
          </div>
        </section>
      </div>

      {/* Row 5: Team Delivery Progress (full width; pipeline forecast lives on Forecast page) */}
      <section className="glass-panel rounded-[24px] p-6 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0F766E] dark:text-[#45D1C2]" />
              Team delivery
            </h2>
            <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5">
              Completed vs open deliverables across active client builds
            </p>
          </div>
          <div className="inline-flex items-center p-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] shrink-0">
            <button
              type="button"
              onClick={() => setDeliveryFilter('all')}
              className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer ${
                deliveryFilter === 'all'
                  ? 'bg-[#0F766E] text-white'
                  : 'text-[#52686e] dark:text-[#b4c6ca]'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setDeliveryFilter('active')}
              className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer whitespace-nowrap ${
                deliveryFilter === 'active'
                  ? 'bg-[#0F766E] text-white'
                  : 'text-[#52686e] dark:text-[#b4c6ca]'
              }`}
            >
              Open items
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
          {displayedTeam.length === 0 ? (
            <div className="md:col-span-2 py-8 text-center text-[13px] text-[#5e7379] dark:text-[#9cb2b7]">
              No team members have open items right now.{' '}
              <button
                type="button"
                onClick={() => setDeliveryFilter('all')}
                className="font-semibold text-[#0F766E] dark:text-[#45D1C2] hover:underline cursor-pointer"
              >
                Show all members
              </button>
            </div>
          ) : (
            displayedTeam.map((m) => (
            <div key={m.name} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2 text-[13px]">
                <span className="font-semibold text-[#111e22] dark:text-white truncate">
                  {m.name}
                  <span className="text-[11.5px] font-normal text-[#5e7379] dark:text-[#9cb2b7] ml-1.5">
                    {m.role}
                  </span>
                </span>
                <span className="font-semibold text-[#0F766E] dark:text-[#45D1C2] tabular-nums shrink-0">
                  {m.rate}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#FEF3DF] dark:bg-[#2E200C] overflow-hidden flex">
                <div
                  className="h-full bg-[#0F766E] dark:bg-[#2A9D8F]"
                  style={{ width: `${m.rate}%` }}
                />
              </div>
              <div className="flex justify-between text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
                <span>{m.doneTasks} completed</span>
                <span>
                  {Math.max(0, m.totalTasks - m.doneTasks)} open · {m.activeProjects} build
                  {m.activeProjects === 1 ? '' : 's'}
                </span>
              </div>
            </div>
            ))
          )}
        </div>
      </section>
      </>
      )}

      {founderPackOpen && founderPackData && (
        <MonthlyFounderPackModal
          data={founderPackData}
          onClose={() => setFounderPackOpen(false)}
        />
      )}
    </div>
  );
};
