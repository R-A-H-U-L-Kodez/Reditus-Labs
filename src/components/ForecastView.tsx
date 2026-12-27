import React, { useMemo, useState } from 'react';
import { Calendar, FileSpreadsheet, FolderKanban, Target } from 'lucide-react';
import { BillingInvoice, INITIAL_RETAINERS, computeInvoiceTotals } from '../data/billingData';
import { ClientRecord } from '../data/clientsData';
import { INITIAL_DEALS, PIPELINE_STAGES } from '../data/crmData';
import { ExpenseRecord } from '../data/expensesData';
import { formatCompactINR, formatCurrency } from '../data/financeData';
import { INITIAL_INFRA_ITEMS } from '../data/infraData';
import { INITIAL_SCHEDULED_PAYMENTS } from '../data/paymentsData';
import { WORKING_CAPITAL_RESERVE } from '../data/partnersData';
import { ProjectRecord } from '../data/projectsData';
import { ScenarioFanChart } from './forecast/ScenarioFanChart';
import { CashBridgeWaterfall } from './forecast/CashBridgeWaterfall';
import { RevenueCertaintyCard } from './forecast/RevenueCertaintyCard';
import { LiquidityCalendarCard, type ScheduledCashEvent } from './forecast/LiquidityCalendarCard';
import { FounderOutlookCard } from './forecast/FounderOutlookCard';
import { MonthlyFounderPackModal, type FounderPackData } from './MonthlyFounderPackModal';

interface ForecastViewProps {
  startingBalance: number;
  billingInvoices: BillingInvoice[];
  expenses: ExpenseRecord[];
  clients: ClientRecord[];
  projects: ProjectRecord[];
  companyRetainedPct?: number;
  reserveMonths?: number;
  founderPackData?: FounderPackData;
}

const BASE_TODAY_ISO = '2026-12-27';

function daysFromToday(isoDate: string): number {
  const target = Date.parse(`${isoDate}T00:00:00Z`);
  const base = Date.parse(`${BASE_TODAY_ISO}T00:00:00Z`);
  if (Number.isNaN(target) || Number.isNaN(base)) return 999;
  return Math.round((target - base) / 86400000);
}

export const ForecastView: React.FC<ForecastViewProps> = ({
  startingBalance,
  billingInvoices,
  expenses,
  clients,
  projects,
  companyRetainedPct = 40,
  reserveMonths = 3,
  founderPackData,
}) => {
  const [founderPackOpen, setFounderPackOpen] = useState(false);
  const [milestoneFilter, setMilestoneFilter] = useState<'all' | 'ready' | 'upcoming'>('all');
  const [renewalFilter, setRenewalFilter] = useState<'all' | 'inflow' | 'outflow'>('all');

  // Core live financial drivers powering every Forecast chart
  const drivers = useMemo(() => {
    const openInvoicesList = billingInvoices
      .filter((i) => i.status !== 'Draft' && i.status !== 'Paid')
      .map((i) => ({
        ...i,
        balance: Math.max(0, computeInvoiceTotals(i).total - i.paidAmount),
      }))
      .filter((i) => i.balance > 0);
    const openReceivables = openInvoicesList.reduce((s, i) => s + i.balance, 0);

    const activeRetainers = INITIAL_RETAINERS.filter((r) => r.active);
    const monthlyRetainers = activeRetainers.reduce((s, r) => s + r.amount, 0);

    const activeInfra = INITIAL_INFRA_ITEMS.filter((it) => it.status !== 'Cancelled');
    const monthlyInfra = activeInfra.reduce((s, it) => s + it.monthlyCost, 0);

    const recurringExpList = expenses.filter((e) => e.recurring && e.status !== 'Rejected');
    const monthlyRecurringExp = recurringExpList.reduce((s, e) => s + e.amount, 0);

    const monthlyBurn = Math.max(monthlyInfra + monthlyRecurringExp, 180000);

    const scheduledOutList = INITIAL_SCHEDULED_PAYMENTS.filter(
      (p) => p.direction === 'Outgoing' && p.status !== 'Paid'
    );
    const scheduledInList = INITIAL_SCHEDULED_PAYMENTS.filter(
      (p) => p.direction === 'Incoming' && p.status !== 'Paid'
    );
    const scheduledOutTotal = scheduledOutList.reduce((s, p) => s + p.amount, 0);

    // Unbilled project milestones
    const milestones = projects
      .flatMap((p) =>
        p.milestones
          .filter((m) => !m.invoiceRef && (m.amount || 0) > 0)
          .map((m) => ({
            id: `${p.id}-${m.id}`,
            project: p.name,
            client: p.client,
            title: m.title,
            dueDate: m.dueDate,
            amount: m.amount || 0,
            done: m.done,
          }))
      )
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    const readyMilestones = milestones.filter((m) => m.done);
    const upcomingMilestones = milestones.filter((m) => !m.done);
    const readyMilestoneTotal = readyMilestones.reduce((s, m) => s + m.amount, 0);
    const upcomingMilestoneTotal = upcomingMilestones.reduce((s, m) => s + m.amount, 0);

    // Deal tiers for certainty layering
    const openDeals = INITIAL_DEALS.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
    const negDeals = openDeals.filter((d) => d.stage === 'Negotiation');
    const midDeals = openDeals.filter((d) => d.stage === 'Proposal' || d.stage === 'Qualified');
    const newDeals = openDeals.filter((d) => d.stage === 'New');

    const weightedPipelineTotal = openDeals.reduce(
      (s, d) => s + Math.round((d.value * d.probability) / 100),
      0
    );

    return {
      openInvoicesList,
      openReceivables,
      activeRetainers,
      monthlyRetainers,
      retainers90d: monthlyRetainers * 3,
      activeInfra,
      monthlyInfra,
      infraOut90d: monthlyInfra * 3,
      recurringExpList,
      monthlyRecurringExp,
      recurringExp90d: monthlyRecurringExp * 3,
      monthlyBurn,
      scheduledOutList,
      scheduledInList,
      scheduledOutTotal,
      milestones,
      readyMilestones,
      upcomingMilestones,
      readyMilestoneTotal,
      upcomingMilestoneTotal,
      negDeals,
      midDeals,
      newDeals,
      weightedPipelineTotal,
      weightedPipelineMonthly: Math.round(weightedPipelineTotal / 3),
    };
  }, [billingInvoices, expenses, projects]);

  // 13-week scheduled cash events feed for Liquidity Heatmap
  const calendarEvents = useMemo<ScheduledCashEvent[]>(() => {
    const out: ScheduledCashEvent[] = [];

    for (const inv of drivers.openInvoicesList) {
      out.push({
        id: `inv-${inv.id}`,
        date: inv.dueDate,
        title: `${inv.client} (${inv.number})`,
        category: inv.status === 'Overdue' ? 'Overdue invoice' : 'Invoice due',
        amount: inv.balance,
        isInflow: true,
      });
    }

    for (const ret of drivers.activeRetainers) {
      out.push({
        id: `ret-1-${ret.id}`,
        date: ret.nextRunDate,
        title: `${ret.client} retainer`,
        category: 'Recurring retainer',
        amount: ret.amount,
        isInflow: true,
      });
      // Project next two monthly billing cycles within 90 days
      const base = new Date(`${ret.nextRunDate}T00:00:00Z`);
      if (!Number.isNaN(base.getTime())) {
        for (const offset of [30, 60]) {
          const d = new Date(base.getTime() + offset * 86400000);
          out.push({
            id: `ret-${offset}-${ret.id}`,
            date: d.toISOString().slice(0, 10),
            title: `${ret.client} retainer`,
            category: 'Recurring retainer',
            amount: ret.amount,
            isInflow: true,
          });
        }
      }
    }

    for (const sp of drivers.scheduledInList) {
      out.push({
        id: `si-${sp.id}`,
        date: sp.dueDate,
        title: sp.counterparty,
        category: 'Scheduled inflow',
        amount: sp.amount,
        isInflow: true,
      });
    }

    for (const sp of drivers.scheduledOutList) {
      out.push({
        id: `so-${sp.id}`,
        date: sp.dueDate,
        title: sp.counterparty,
        category: 'Scheduled payout',
        amount: sp.amount,
        isInflow: false,
      });
    }

    for (const inf of drivers.activeInfra) {
      out.push({
        id: `inf-${inf.id}`,
        date: inf.renewalDate,
        title: inf.name,
        category: 'Infra renewal',
        amount: inf.monthlyCost,
        isInflow: false,
      });
    }

    for (const ms of drivers.milestones) {
      out.push({
        id: `ms-${ms.id}`,
        date: ms.dueDate,
        title: `${ms.client} — ${ms.title}`,
        category: ms.done ? 'Ready milestone' : 'Upcoming milestone',
        amount: ms.amount,
        isInflow: true,
      });
    }

    return out;
  }, [drivers]);

  // Dual-bar Probability-Weighted Sales Pipeline Funnel
  const funnelSummary = useMemo(() => {
    const stages = PIPELINE_STAGES.map((stage) => {
      const deals = INITIAL_DEALS.filter((d) => d.stage === stage.id);
      const value = deals.reduce((s, d) => s + d.value, 0);
      const weighted = deals.reduce((s, d) => s + Math.round((d.value * d.probability) / 100), 0);
      const avgProb =
        deals.length > 0
          ? Math.round(deals.reduce((s, d) => s + d.probability, 0) / deals.length)
          : stage.defaultProb;
      return {
        id: stage.id,
        label: stage.label,
        count: deals.length,
        value,
        weighted,
        avgProb,
      };
    });
    const maxValue = Math.max(...stages.map((s) => s.value), 1);
    const openPipeline = stages
      .filter((s) => s.id !== 'Won')
      .reduce((sum, s) => sum + s.value, 0);
    const weightedForecast = stages
      .filter((s) => s.id !== 'Won')
      .reduce((sum, s) => sum + s.weighted, 0);
    const wonCount = INITIAL_DEALS.filter((d) => d.stage === 'Won').length;
    const lostCount = INITIAL_DEALS.filter((d) => d.stage === 'Lost').length;
    const winRate =
      wonCount + lostCount > 0 ? ((wonCount / (wonCount + lostCount)) * 100).toFixed(1) : '0.0';
    return { stages, maxValue, openPipeline, weightedForecast, winRate };
  }, []);

  // Upcoming Renewals Timeline
  const upcomingRenewals = useMemo(() => {
    const clientItems = clients.map((c) => ({
      id: `cl-${c.id}`,
      kind: 'Client retainer',
      name: c.name,
      date: c.renewalDate,
      days: daysFromToday(c.renewalDate),
      amount: c.retainerValue,
      isInflow: true,
    }));
    const infraItems = drivers.activeInfra.map((it) => ({
      id: `inf-${it.id}`,
      kind: 'Infra renewal',
      name: it.name,
      date: it.renewalDate,
      days: daysFromToday(it.renewalDate),
      amount: it.monthlyCost,
      isInflow: false,
    }));
    return [...clientItems, ...infraItems]
      .filter((item) => {
        if (renewalFilter === 'inflow') return item.isInflow;
        if (renewalFilter === 'outflow') return !item.isInflow;
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [clients, drivers.activeInfra, renewalFilter]);

  const filteredMilestones = useMemo(() => {
    if (milestoneFilter === 'ready') return drivers.readyMilestones;
    if (milestoneFilter === 'upcoming') return drivers.upcomingMilestones;
    return drivers.milestones;
  }, [drivers.milestones, drivers.readyMilestones, drivers.upcomingMilestones, milestoneFilter]);

  const totalUnbilledMilestones = drivers.milestones.reduce((s, m) => s + m.amount, 0);

  const projectedRevenue90d =
    drivers.openReceivables +
    drivers.retainers90d +
    drivers.readyMilestoneTotal +
    drivers.weightedPipelineTotal;

  const projectedNet90d =
    projectedRevenue90d -
    (drivers.infraOut90d + drivers.recurringExp90d + drivers.scheduledOutTotal);

  return (
    <div className="flex flex-col gap-5">
      {/* Compact Workspace Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-[#5e7379] dark:text-[#9cb2b7]">
          Interactive cash scenarios, liquidity calendar, revenue certainty layers, and next-quarter profit outlook.
        </p>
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

      {/* Hero Row: 180-Day Probabilistic Scenario Fan Chart with What-If Levers */}
      <ScenarioFanChart
        startingBalance={startingBalance}
        openReceivables={drivers.openReceivables}
        monthlyRetainers={drivers.monthlyRetainers}
        weightedPipelineMonthly={drivers.weightedPipelineMonthly}
        monthlyBurn={drivers.monthlyBurn}
        reserveMonths={reserveMonths}
      />

      {/* Row 2: 90-Day Cash Bridge Waterfall + Concentric Revenue Certainty Layers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 flex flex-col">
          <CashBridgeWaterfall
            startingBalance={startingBalance}
            openReceivables={drivers.openReceivables}
            retainers90d={drivers.retainers90d}
            readyMilestones={drivers.readyMilestoneTotal}
            weightedPipeline90d={drivers.weightedPipelineTotal}
            infraOut90d={drivers.infraOut90d}
            recurringExp90d={drivers.recurringExp90d}
            scheduledOut={drivers.scheduledOutTotal}
            companyRetainedPct={companyRetainedPct}
          />
        </div>
        <div className="lg:col-span-5 flex flex-col">
          <RevenueCertaintyCard
            contractedAmount={drivers.openReceivables + drivers.retainers90d}
            contractedCount={drivers.openInvoicesList.length + drivers.activeRetainers.length}
            committedAmount={
              drivers.readyMilestoneTotal + drivers.negDeals.reduce((s, d) => s + d.value, 0)
            }
            committedCount={drivers.readyMilestones.length + drivers.negDeals.length}
            probableAmount={drivers.midDeals.reduce((s, d) => s + d.value, 0)}
            probableCount={drivers.midDeals.length}
            speculativeAmount={
              drivers.upcomingMilestoneTotal + drivers.newDeals.reduce((s, d) => s + d.value, 0)
            }
            speculativeCount={drivers.upcomingMilestones.length + drivers.newDeals.length}
          />
        </div>
      </div>

      {/* Row 3: 13-Week Liquidity Heatmap + Next-Quarter Founder Profit Outlook */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 flex flex-col">
          <LiquidityCalendarCard events={calendarEvents} baseDateIso={BASE_TODAY_ISO} />
        </div>
        <div className="lg:col-span-5 flex flex-col">
          <FounderOutlookCard
            projectedNet90d={projectedNet90d}
            projectedRevenue90d={projectedRevenue90d}
            companyRetainedPct={companyRetainedPct}
            monthlyBurn={drivers.monthlyBurn}
            currentReserve={WORKING_CAPITAL_RESERVE}
            reserveMonths={reserveMonths}
          />
        </div>
      </div>

      {/* Row 4: Probability-Weighted Dual-Bar Pipeline + Upcoming Renewals Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#D97706] dark:text-[#F6B95E]" />
                  Pipeline revenue forecast
                </h2>
                <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5 tabular-nums">
                  Gross {formatCompactINR(funnelSummary.openPipeline)} · Weighted{' '}
                  {formatCompactINR(funnelSummary.weightedForecast)} · {funnelSummary.winRate}% win rate
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[#5e7379] dark:text-[#9cb2b7] shrink-0">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-[#0F766E] dark:bg-[#45D1C2]" />
                  Late-stage
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-[#D97706] dark:bg-[#F6B95E]" />
                  Early-stage
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-[#0F766E]/25 dark:bg-[#45D1C2]/25" />
                  Gross
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3.5">
              {funnelSummary.stages.map((st) => {
                const grossPct = Math.max(8, Math.round((st.value / funnelSummary.maxValue) * 100));
                const weightedPct = Math.max(
                  st.weighted > 0 ? 6 : 0,
                  Math.round((st.weighted / funnelSummary.maxValue) * 100)
                );
                const isLate = st.id === 'Negotiation' || st.id === 'Won';
                return (
                  <div key={st.id} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-[13px]">
                      <span className="font-medium text-[#1c3036] dark:text-[#e6eff1]">
                        {st.label}
                        <span className="text-[#6d8288] dark:text-[#8ea5aa] font-normal ml-1.5 tabular-nums text-[12px]">
                          · {st.count} {st.count === 1 ? 'deal' : 'deals'} · {st.avgProb}% avg
                        </span>
                      </span>
                      <span className="tabular-nums text-[12.5px]">
                        <strong className="text-[#111e22] dark:text-white">
                          {formatCompactINR(st.weighted)}
                        </strong>{' '}
                        <span className="text-[#6d8288] dark:text-[#8ea5aa]">
                          / {formatCompactINR(st.value)}
                        </span>
                      </span>
                    </div>
                    <div className="relative h-3 w-full rounded-full bg-black/[0.04] dark:bg-white/[0.07] overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-[#0F766E]/20 dark:bg-[#45D1C2]/20"
                        style={{ width: `${grossPct}%` }}
                      />
                      <div
                        className={`relative h-full rounded-full ${
                          isLate ? 'bg-[#0F766E] dark:bg-[#45D1C2]' : 'bg-[#D97706] dark:bg-[#F6B95E]'
                        }`}
                        style={{ width: `${weightedPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-[12px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
            <span>Expected value (active deals)</span>
            <span className="font-semibold text-[#111e22] dark:text-white">
              {formatCurrency(funnelSummary.weightedForecast, 0)}
            </span>
          </div>
        </section>

        <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#0F766E] dark:text-[#45D1C2]" />
                Upcoming renewals
              </h2>
              <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5">
                Client retainers and scheduled cloud / software renewals
              </p>
            </div>
            <div className="inline-flex items-center p-0.5 rounded-full bg-black/[0.04] dark:bg-white/[0.07]">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'inflow', label: 'Retainers' },
                  { id: 'outflow', label: 'Infra' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setRenewalFilter(f.id)}
                  className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer whitespace-nowrap ${
                    renewalFilter === f.id
                      ? 'bg-[#0F766E] text-white'
                      : 'text-[#52686e] dark:text-[#b4c6ca]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px] max-h-[290px] overflow-y-auto reditus-scroll pr-1">
            {upcomingRenewals.length === 0 ? (
              <div className="py-8 text-center text-[13px] text-[#5e7379] dark:text-[#9cb2b7]">
                No upcoming items in this category.{' '}
                <button
                  type="button"
                  onClick={() => setRenewalFilter('all')}
                  className="font-semibold text-[#0F766E] dark:text-[#45D1C2] hover:underline cursor-pointer"
                >
                  Show all
                </button>
              </div>
            ) : (
              upcomingRenewals.map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-[#111e22] dark:text-white truncate">
                    {r.name}
                  </div>
                  <div className="text-[11.5px] text-[#6d8288] dark:text-[#8ea5aa] tabular-nums">
                    {r.kind} · {r.date} ·{' '}
                    <span
                      className={
                        r.days <= 14
                          ? 'font-semibold text-[#B45309] dark:text-[#F6B95E]'
                          : ''
                      }
                    >
                      {r.days <= 0 ? 'Due now' : `in ${r.days}d`}
                    </span>
                  </div>
                </div>
                <span
                  className={`font-semibold tabular-nums shrink-0 ${
                    r.isInflow
                      ? 'text-[#0F766E] dark:text-[#45D1C2]'
                      : 'text-[#B45309] dark:text-[#F6B95E]'
                  }`}
                >
                  {r.isInflow ? '+ ' : '− '}
                  {formatCurrency(r.amount, 0)}
                </span>
              </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Row 5: Filterable Future Billable Milestones */}
      <section className="glass-panel rounded-[24px] p-5 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-[18px] font-semibold text-[#111e22] dark:text-white flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-[#0F766E] dark:text-[#45D1C2]" />
              Future billable milestones
            </h2>
            <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5 tabular-nums">
              {drivers.milestones.length} unbilled deliverables ·{' '}
              {formatCurrency(totalUnbilledMilestones, 0)} total pending
            </p>
          </div>

          <div className="inline-flex items-center p-0.5 rounded-full bg-black/[0.04] dark:bg-white/[0.07]">
            {(
              [
                { id: 'all', label: `All (${drivers.milestones.length})` },
                { id: 'ready', label: `Ready (${drivers.readyMilestones.length})` },
                { id: 'upcoming', label: `Upcoming (${drivers.upcomingMilestones.length})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setMilestoneFilter(f.id)}
                className={`px-3 py-1 rounded-full text-[12px] font-semibold cursor-pointer whitespace-nowrap ${
                  milestoneFilter === f.id
                    ? 'bg-[#0F766E] text-white'
                    : 'text-[#52686e] dark:text-[#b4c6ca]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto reditus-scroll">
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
              <th className="pb-2.5 pr-3 font-medium">Milestone</th>
              <th className="pb-2.5 pr-3 font-medium">Client / Project</th>
              <th className="pb-2.5 pr-3 font-medium">Target Date</th>
              <th className="pb-2.5 pr-3 font-medium">Stage</th>
              <th className="pb-2.5 text-right font-medium">Expected Fee</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
            {filteredMilestones.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[#5e7379] dark:text-[#9cb2b7]">
                  No milestones match this filter.
                </td>
              </tr>
            ) : (
              filteredMilestones.map((m) => (
                <tr
                  key={m.id}
                  className="hover:bg-white/30 dark:hover:bg-white/[0.03] transition-colors"
                >
                  <td className="py-3 pr-3 font-medium text-[#111e22] dark:text-white">
                    {m.title}
                  </td>
                  <td className="py-3 pr-3">
                    <div className="text-[#111e22] dark:text-white">{m.client}</div>
                    <div className="text-[11px] text-[#6d8288] dark:text-[#8ea5aa]">
                      {m.project}
                    </div>
                  </td>
                  <td className="py-3 pr-3 tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                    {m.dueDate}
                  </td>
                  <td className="py-3 pr-3">
                    <span
                      className={`text-[12px] font-semibold ${
                        m.done
                          ? 'text-[#0F766E] dark:text-[#45D1C2]'
                          : 'text-[#B45309] dark:text-[#F6B95E]'
                      }`}
                    >
                      {m.done ? 'Ready to bill' : 'Upcoming'}
                    </span>
                  </td>
                  <td className="py-3 text-right tabular-nums font-semibold text-[#0F766E] dark:text-[#45D1C2]">
                    {formatCurrency(m.amount, 0)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </section>

      {founderPackOpen && founderPackData && (
        <MonthlyFounderPackModal
          data={founderPackData}
          onClose={() => setFounderPackOpen(false)}
        />
      )}
    </div>
  );
};
