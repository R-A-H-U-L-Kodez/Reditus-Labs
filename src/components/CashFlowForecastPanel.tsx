import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, CalendarClock } from 'lucide-react';
import { BillingInvoice, INITIAL_RETAINERS, computeInvoiceTotals } from '../data/billingData';
import { ExpenseRecord } from '../data/expensesData';
import { INITIAL_INFRA_ITEMS } from '../data/infraData';
import { INITIAL_SCHEDULED_PAYMENTS } from '../data/paymentsData';
import { formatCompactINR, formatCurrency } from '../data/financeData';

export type ForecastHorizon = 30 | 60 | 90;

interface CashFlowForecastPanelProps {
  startingBalance: number;
  billingInvoices: BillingInvoice[];
  expenses: ExpenseRecord[];
}

export function compute30DayProjectedCash(
  startingBalance: number,
  billingInvoices: BillingInvoice[],
  expenses: ExpenseRecord[]
): number {
  const openReceivables = billingInvoices
    .filter((i) => i.status !== 'Draft' && i.status !== 'Paid')
    .reduce((s, i) => s + Math.max(0, computeInvoiceTotals(i).total - i.paidAmount), 0);
  const monthlyRetainers = INITIAL_RETAINERS.filter((r) => r.active).reduce(
    (s, r) => s + r.amount,
    0
  );
  const schIn = INITIAL_SCHEDULED_PAYMENTS.filter(
    (p) => p.direction === 'Incoming' && p.status !== 'Paid'
  ).reduce((s, p) => s + p.amount, 0);
  const schOut = INITIAL_SCHEDULED_PAYMENTS.filter(
    (p) => p.direction === 'Outgoing' && p.status !== 'Paid'
  ).reduce((s, p) => s + p.amount, 0);
  const monthlyRecurringExp = expenses
    .filter((e) => e.recurring && e.status !== 'Rejected')
    .reduce((s, e) => s + e.amount, 0);
  const monthlyInfra = INITIAL_INFRA_ITEMS.filter((it) => it.status !== 'Cancelled').reduce(
    (s, it) => s + it.monthlyCost,
    0
  );

  return (
    startingBalance +
    Math.round(openReceivables * 0.75) +
    monthlyRetainers +
    schIn -
    (monthlyRecurringExp + monthlyInfra + schOut)
  );
}

export const CashFlowForecastPanel: React.FC<CashFlowForecastPanelProps> = ({
  startingBalance,
  billingInvoices,
  expenses,
}) => {
  const [horizon, setHorizon] = useState<ForecastHorizon>(30);

  const forecast = useMemo(() => {
    const months = horizon / 30; // 1, 2, or 3
    const openInvoicesList = billingInvoices
      .filter((i) => i.status !== 'Draft' && i.status !== 'Paid')
      .map((i) => ({
        number: i.number,
        client: i.client,
        status: i.status,
        balance: Math.max(0, computeInvoiceTotals(i).total - i.paidAmount),
      }))
      .filter((i) => i.balance > 0);

    const openReceivables = openInvoicesList.reduce((s, i) => s + i.balance, 0);
    const activeRetainers = INITIAL_RETAINERS.filter((r) => r.active);
    const monthlyRetainerTotal = activeRetainers.reduce((s, r) => s + r.amount, 0);

    const scheduledIncoming = INITIAL_SCHEDULED_PAYMENTS.filter(
      (p) => p.direction === 'Incoming' && p.status !== 'Paid'
    );
    const scheduledOutgoing = INITIAL_SCHEDULED_PAYMENTS.filter(
      (p) => p.direction === 'Outgoing' && p.status !== 'Paid'
    );
    const scheduledInTotal = scheduledIncoming.reduce((s, p) => s + p.amount, 0);
    const scheduledOutTotal = scheduledOutgoing.reduce((s, p) => s + p.amount, 0);

    const recurringExpenses = expenses.filter((e) => e.recurring && e.status !== 'Rejected');
    const monthlyRecurringExp = recurringExpenses.reduce((s, e) => s + e.amount, 0);
    const activeInfra = INITIAL_INFRA_ITEMS.filter((it) => it.status !== 'Cancelled');
    const monthlyInfraCost = activeInfra.reduce((s, it) => s + it.monthlyCost, 0);

    const monthlyOutflow = monthlyRecurringExp + monthlyInfraCost;
    // Assume 75% of open invoices collected in first 30 days, remaining 25% in 31–60 days
    const points = [
      { label: 'Today', day: 0, inflows: 0, outflows: 0, balance: startingBalance },
    ];
    let running = startingBalance;
    for (let m = 1; m <= months; m++) {
      const invCollect =
        m === 1 ? Math.round(openReceivables * 0.75) : m === 2 ? Math.round(openReceivables * 0.25) : 0;
      const inM = invCollect + monthlyRetainerTotal + (m === 1 ? scheduledInTotal : 0);
      const outM = monthlyOutflow + (m === 1 ? scheduledOutTotal : 0);
      running = Math.max(0, running + inM - outM);
      points.push({
        label: `Day ${m * 30}`,
        day: m * 30,
        inflows: inM,
        outflows: outM,
        balance: running,
      });
    }

    const totalInflows = points.reduce((s, p) => s + p.inflows, 0);
    const totalOutflows = points.reduce((s, p) => s + p.outflows, 0);
    const endingBalance = points[points.length - 1].balance;
    const netDelta = endingBalance - startingBalance;
    const runwayMonths =
      monthlyOutflow > 0 ? (endingBalance / monthlyOutflow).toFixed(1) : '∞';

    return {
      points,
      totalInflows,
      totalOutflows,
      endingBalance,
      netDelta,
      runwayMonths,
      openInvoicesList,
      activeRetainers,
      scheduledIncoming,
      scheduledOutgoing,
      recurringExpenses,
      activeInfra,
      monthlyInfraCost,
      monthlyRecurringExp,
    };
  }, [billingInvoices, expenses, horizon, startingBalance]);

  // SVG chart geometry
  const width = 680;
  const height = 228;
  const padL = 64;
  const padR = 36;
  const padT = 32;
  const padB = 30;
  const vals = forecast.points.map((p) => p.balance);
  const minVal = Math.max(0, Math.min(...vals) * 0.85);
  const maxVal = Math.max(...vals, 1) * 1.1;
  const span = Math.max(1, maxVal - minVal);
  const stepX = (width - padL - padR) / Math.max(1, forecast.points.length - 1);

  const coords = forecast.points.map((p, idx) => ({
    ...p,
    x: padL + idx * stepX,
    y: height - padB - ((p.balance - minVal) / span) * (height - padT - padB),
  }));

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padB).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padB).toFixed(1)} Z`;

  return (
    <div className="flex flex-col gap-5">
      {/* Controls & Horizon Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold text-[#111e22] dark:text-white flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#0F766E] dark:text-[#45D1C2]" />
            Cash flow forecast
          </h2>
          <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5">
            Projected balance from open invoices, recurring retainers, scheduled payments, and monthly cloud/AI bills.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-full bg-black/[0.05] dark:bg-white/[0.07]">
          {([30, 60, 90] as ForecastHorizon[]).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setHorizon(days)}
              className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                horizon === days
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'text-[#42585e] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
              }`}
            >
              {days} Days
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <section className="glass-panel rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
        <div className="p-5 flex flex-col justify-between gap-1">
          <span className="text-[12.5px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Starting balance</span>
          <span className="text-[24px] font-semibold tabular-nums text-[#111e22] dark:text-white">
            {formatCompactINR(startingBalance)}
          </span>
        </div>
        <div className="p-5 flex flex-col justify-between gap-1">
          <span className="text-[12.5px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Expected inflows ({horizon}d)</span>
          <span className="text-[24px] font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2]">
            + {formatCompactINR(forecast.totalInflows)}
          </span>
        </div>
        <div className="p-5 flex flex-col justify-between gap-1">
          <span className="text-[12.5px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Expected outflows ({horizon}d)</span>
          <span className="text-[24px] font-semibold tabular-nums text-[#B45309] dark:text-[#F6B95E]">
            − {formatCompactINR(forecast.totalOutflows)}
          </span>
        </div>
        <div className="p-5 flex flex-col justify-between gap-1">
          <span className="text-[12.5px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Projected balance (Day {horizon})</span>
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-[24px] font-semibold tabular-nums text-[#111e22] dark:text-white">
              {formatCompactINR(forecast.endingBalance)}
            </span>
            <span className="text-[11.5px] font-semibold text-[#0F766E] dark:text-[#45D1C2] tabular-nums">
              {forecast.runwayMonths} mo runway
            </span>
          </div>
        </div>
      </section>

      {/* Projection Chart */}
      <section className="glass-panel rounded-[24px] p-5 lg:p-6">
        <div className="w-full overflow-x-auto reditus-scroll">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[420px] h-[220px]"
            role="img"
            aria-label={`${horizon}-day projected cash balance chart`}
          >
            <defs>
              <linearGradient id="forecastFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0F766E" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#0F766E" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {[0, 0.5, 1].map((t) => {
              const y = height - padB - t * (height - padT - padB);
              const val = minVal + t * span;
              return (
                <g key={t}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={width - padR}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity="0.08"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10.5"
                    className="fill-[#6d8288] dark:fill-[#9cb2b7] tabular-nums"
                  >
                    {formatCompactINR(val)}
                  </text>
                </g>
              );
            })}
            <path d={areaPath} fill="url(#forecastFill)" />
            <path
              d={linePath}
              fill="none"
              stroke="#0F766E"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {coords.map((c) => (
              <g key={c.label}>
                <circle cx={c.x} cy={c.y} r="5.5" fill="#0F766E" stroke="#ffffff" strokeWidth="2" />
                <text
                  x={c.x}
                  y={Math.max(15, c.y - 12)}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="600"
                  className="fill-[#111e22] dark:fill-white tabular-nums"
                >
                  {formatCompactINR(c.balance)}
                </text>
                <text
                  x={c.x}
                  y={height - 6}
                  textAnchor="middle"
                  fontSize="11.5"
                  className="fill-[#5e7379] dark:fill-[#9cb2b7]"
                >
                  {c.label}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </section>

      {/* Drivers Breakdown: Inflows & Outflows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="glass-panel rounded-[24px] p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <ArrowDownLeft className="w-4 h-4 text-[#0F766E] dark:text-[#45D1C2]" />
            <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white">
              Expected inflows
            </h3>
          </div>
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
            {forecast.openInvoicesList.map((inv) => (
              <div key={inv.number} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium text-[#111e22] dark:text-white truncate">
                    {inv.client}
                  </div>
                  <div className="text-[11.5px] text-[#6d8288] tabular-nums">
                    {inv.number} · {inv.status}
                  </div>
                </div>
                <span className="font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2] shrink-0">
                  + {formatCurrency(inv.balance, 0)}
                </span>
              </div>
            ))}
            {forecast.activeRetainers.map((ret) => (
              <div key={ret.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium text-[#111e22] dark:text-white truncate">
                    {ret.client} (Retainer)
                  </div>
                  <div className="text-[11.5px] text-[#6d8288]">
                    {ret.description} · {horizon / 30} mo
                  </div>
                </div>
                <span className="font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2] shrink-0">
                  + {formatCurrency(ret.amount * (horizon / 30), 0)}
                </span>
              </div>
            ))}
            {forecast.scheduledIncoming.map((sp) => (
              <div key={sp.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium text-[#111e22] dark:text-white truncate">
                    {sp.counterparty}
                  </div>
                  <div className="text-[11.5px] text-[#6d8288] tabular-nums">
                    Scheduled · Due {sp.dueDate}
                  </div>
                </div>
                <span className="font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2] shrink-0">
                  + {formatCurrency(sp.amount, 0)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="glass-panel rounded-[24px] p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <ArrowUpRight className="w-4 h-4 text-[#B45309] dark:text-[#F6B95E]" />
            <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white">
              Expected outflows
            </h3>
          </div>
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
            <div className="py-2.5 flex items-center justify-between gap-3">
              <div>
                <div className="font-medium text-[#111e22] dark:text-white">
                  Monthly cloud, LLM & infra bills
                </div>
                <div className="text-[11.5px] text-[#6d8288] tabular-nums">
                  {forecast.activeInfra.length} active tools · {horizon / 30} mo
                </div>
              </div>
              <span className="font-semibold tabular-nums text-[#B45309] dark:text-[#F6B95E] shrink-0">
                − {formatCurrency(forecast.monthlyInfraCost * (horizon / 30), 0)}
              </span>
            </div>
            {forecast.monthlyRecurringExp > 0 && (
              <div className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-[#111e22] dark:text-white">
                    Recurring operating expenses
                  </div>
                  <div className="text-[11.5px] text-[#6d8288] tabular-nums">
                    {forecast.recurringExpenses.length} recurring items · {horizon / 30} mo
                  </div>
                </div>
                <span className="font-semibold tabular-nums text-[#B45309] dark:text-[#F6B95E] shrink-0">
                  − {formatCurrency(forecast.monthlyRecurringExp * (horizon / 30), 0)}
                </span>
              </div>
            )}
            {forecast.scheduledOutgoing.map((sp) => (
              <div key={sp.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium text-[#111e22] dark:text-white truncate">
                    {sp.counterparty}
                  </div>
                  <div className="text-[11.5px] text-[#6d8288] tabular-nums">
                    Scheduled · Due {sp.dueDate}
                  </div>
                </div>
                <span className="font-semibold tabular-nums text-[#B45309] dark:text-[#F6B95E] shrink-0">
                  − {formatCurrency(sp.amount, 0)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
