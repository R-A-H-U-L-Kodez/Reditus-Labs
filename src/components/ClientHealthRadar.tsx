import React, { useMemo, useState } from 'react';
import { ArrowUpRight, ShieldAlert } from 'lucide-react';
import { BillingInvoice, computeInvoiceTotals } from '../data/billingData';
import { ClientRecord } from '../data/clientsData';
import { formatCompactINR, formatCurrency } from '../data/financeData';
import { ProjectRecord } from '../data/projectsData';

const TODAY_ISO = '2026-12-27';

export type HealthTier = 'Healthy' | 'Watch' | 'At Risk';

export interface ClientHealthMetrics {
  client: ClientRecord;
  score: number;
  tier: HealthTier;
  marginPct: number;
  overdueCount: number;
  overdueAmount: number;
  missedMilestones: number;
  renewalDays: number;
  flags: string[];
}

function daysUntil(isoDate: string): number {
  const target = Date.parse(`${isoDate}T00:00:00Z`);
  const base = Date.parse(`${TODAY_ISO}T00:00:00Z`);
  if (Number.isNaN(target) || Number.isNaN(base)) return 180;
  return Math.round((target - base) / 86400000);
}

export function computeClientHealth(
  client: ClientRecord,
  billingInvoices: BillingInvoice[],
  projects: ProjectRecord[]
): ClientHealthMetrics {
  const marginPct =
    client.totalRevenueYtd > 0
      ? ((client.totalRevenueYtd - client.deliveryCostYtd) / client.totalRevenueYtd) * 100
      : 0;

  const clientInvoices = billingInvoices.filter(
    (inv) => inv.client.toLowerCase() === client.name.toLowerCase()
  );
  const overdueInvoices = clientInvoices.filter((inv) => inv.status === 'Overdue');
  const overdueAmount = overdueInvoices.reduce((s, inv) => {
    const { total } = computeInvoiceTotals(inv);
    return s + Math.max(0, total - inv.paidAmount);
  }, 0);

  const clientProjects = projects.filter(
    (p) => p.client.toLowerCase() === client.name.toLowerCase()
  );
  const missedMilestones = clientProjects.reduce((count, p) => {
    const late = p.milestones.filter((m) => !m.done && m.dueDate < TODAY_ISO).length;
    return count + late;
  }, 0);

  const renewalDays = daysUntil(client.renewalDate);

  let score = 100;
  const flags: string[] = [];

  if (client.status === 'At Risk') {
    score -= 22;
    flags.push('Marked at risk');
  }
  if (overdueInvoices.length > 0) {
    score -= Math.min(35, overdueInvoices.length * 20);
    flags.push(
      `${overdueInvoices.length} overdue ${overdueInvoices.length === 1 ? 'invoice' : 'invoices'}`
    );
  }
  if (missedMilestones > 0) {
    score -= Math.min(28, missedMilestones * 12);
    flags.push(
      `${missedMilestones} missed ${missedMilestones === 1 ? 'milestone' : 'milestones'}`
    );
  }
  if (renewalDays <= 30) {
    score -= renewalDays <= 0 ? 18 : 12;
    flags.push(renewalDays <= 0 ? 'Renewal past due' : `Renews in ${renewalDays}d`);
  }
  if (marginPct < 30) {
    score -= 25;
    flags.push(`Low margin (${marginPct.toFixed(0)}%)`);
  } else if (marginPct < 45) {
    score -= 10;
    flags.push(`Tight margin (${marginPct.toFixed(0)}%)`);
  }

  score = Math.max(12, Math.min(100, Math.round(score)));
  const tier: HealthTier = score >= 75 ? 'Healthy' : score >= 50 ? 'Watch' : 'At Risk';

  return {
    client,
    score,
    tier,
    marginPct,
    overdueCount: overdueInvoices.length,
    overdueAmount,
    missedMilestones,
    renewalDays,
    flags,
  };
}

interface ClientHealthRadarProps {
  clients: ClientRecord[];
  billingInvoices: BillingInvoice[];
  projects: ProjectRecord[];
  onOpenClient: (clientId: string) => void;
}

export const ClientHealthRadar: React.FC<ClientHealthRadarProps> = ({
  clients,
  billingInvoices,
  projects,
  onOpenClient,
}) => {
  const [filter, setFilter] = useState<'all' | 'flagged' | 'renewal'>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const metrics = useMemo(
    () =>
      clients
        .map((c) => computeClientHealth(c, billingInvoices, projects))
        .sort((a, b) => a.score - b.score),
    [billingInvoices, clients, projects]
  );

  const summary = useMemo(() => {
    const healthy = metrics.filter((m) => m.tier === 'Healthy').length;
    const watch = metrics.filter((m) => m.tier === 'Watch').length;
    const atRiskList = metrics.filter((m) => m.tier === 'At Risk');
    const atRiskRetainer = atRiskList.reduce((s, m) => s + m.client.retainerValue, 0);
    const soonRenewals = metrics.filter((m) => m.renewalDays <= 30).length;
    return { healthy, watch, atRisk: atRiskList.length, atRiskRetainer, soonRenewals };
  }, [metrics]);

  const filtered = useMemo(() => {
    if (filter === 'flagged') return metrics.filter((m) => m.flags.length > 0);
    if (filter === 'renewal') return metrics.filter((m) => m.renewalDays <= 45);
    return metrics;
  }, [filter, metrics]);

  const focused = metrics.find((m) => m.client.id === hoveredId) ?? metrics[0];

  // SVG Bubble Quadrant Geometry (generous padding prevents top/right bubble and label clipping)
  const W = 780;
  const H = 310;
  const padL = 64;
  const padR = 52;
  const padT = 46;
  const padB = 48;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxRetainer = Math.max(...metrics.map((m) => m.client.retainerValue), 1);
  // Clamp renewal axis 0..180 days so upcoming renewals stay visually spread out
  const xAt = (days: number) => {
    const clamped = Math.max(0, Math.min(180, days));
    return padL + (clamped / 180) * plotW;
  };
  const yAt = (score: number) => padT + plotH - (Math.max(0, Math.min(100, score)) / 100) * plotH;
  const rAt = (retainer: number) => 12 + Math.sqrt(retainer / maxRetainer) * 10;

  const tierColor = (tier: HealthTier) => {
    if (tier === 'Healthy') return '#0F766E';
    if (tier === 'Watch') return '#D97706';
    return '#C83E2B';
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass-inner rounded-[16px] p-4">
          <div className="text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Healthy</div>
          <div className="text-[24px] font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2] mt-1">
            {summary.healthy}
          </div>
          <div className="text-[11px] text-[#6d8288] dark:text-[#8ea5aa]">Score 75–100</div>
        </div>
        <div className="glass-inner rounded-[16px] p-4">
          <div className="text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Watch list</div>
          <div className="text-[24px] font-semibold tabular-nums text-[#D97706] dark:text-[#F6B95E] mt-1">
            {summary.watch}
          </div>
          <div className="text-[11px] text-[#6d8288] dark:text-[#8ea5aa]">Score 50–74</div>
        </div>
        <div className="glass-inner rounded-[16px] p-4">
          <div className="text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0]">At-risk retainer</div>
          <div className="text-[24px] font-mono-num font-semibold text-[#C83E2B] dark:text-[#F88373] mt-1">
            {formatCompactINR(summary.atRiskRetainer)}
          </div>
          <div className="text-[11px] text-[#6d8288] dark:text-[#8ea5aa] tabular-nums">
            {summary.atRisk} {summary.atRisk === 1 ? 'account' : 'accounts'} &lt; 50
          </div>
        </div>
        <div className="glass-inner rounded-[16px] p-4">
          <div className="text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Renewals ≤ 30d</div>
          <div className="text-[24px] font-semibold tabular-nums text-[#111e22] dark:text-white mt-1">
            {summary.soonRenewals}
          </div>
          <div className="text-[11px] text-[#6d8288] dark:text-[#8ea5aa]">Action window</div>
        </div>
      </div>

      {/* 2D Churn Radar Matrix */}
      <div className="glass-inner rounded-[20px] p-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#D97706] dark:text-[#F6B95E]" />
              Renewal vs. health quadrant
            </h3>
            <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5">
              Bubble size reflects monthly retainer · click any account bubble to open its profile
            </p>
          </div>
          {focused && (
            <div className="text-right text-[12px] tabular-nums">
              <div className="font-semibold text-[#111e22] dark:text-white">
                {focused.client.name} · {focused.score}/100
              </div>
              <div className="text-[#5e7379] dark:text-[#9cb2b7]">
                {focused.marginPct.toFixed(0)}% margin ·{' '}
                {focused.renewalDays <= 0 ? 'Due now' : `${focused.renewalDays}d to renewal`}
              </div>
            </div>
          )}
        </div>

        <div className="w-full overflow-x-auto reditus-scroll">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full min-w-[540px] h-[310px]"
            role="img"
            aria-label="Client renewal proximity versus health score bubble chart"
            onMouseLeave={() => setHoveredId(null)}
          >
            {/* Urgent Churn Zone tint (bottom-left: <=45d & <60 score) */}
            <rect
              x={padL}
              y={yAt(60)}
              width={xAt(45) - padL}
              height={yAt(0) - yAt(60)}
              fill="#D97706"
              fillOpacity="0.08"
              rx="8"
            />
            <text
              x={padL + 10}
              y={yAt(60) + 16}
              fontSize="10"
              fontWeight="600"
              className="fill-[#C83E2B] dark:fill-[#F88373]"
            >
              Immediate attention
            </text>

            {/* Quadrant Hairlines */}
            <line
              x1={padL}
              y1={yAt(75)}
              x2={W - padR}
              y2={yAt(75)}
              stroke="currentColor"
              strokeOpacity="0.16"
              strokeDasharray="4 4"
            />
            <text
              x={W - padR}
              y={yAt(75) - 6}
              textAnchor="end"
              fontSize="9.5"
              className="fill-[#0F766E] dark:fill-[#45D1C2]"
            >
              Healthy threshold (75)
            </text>

            <line
              x1={xAt(30)}
              y1={padT}
              x2={xAt(30)}
              y2={H - padB}
              stroke="#D97706"
              strokeOpacity="0.4"
              strokeDasharray="4 4"
            />
            <text
              x={xAt(30)}
              y={padT - 14}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="600"
              className="fill-[#C83E2B] dark:fill-[#F88373]"
            >
              30d window
            </text>

            {/* Y-axis ticks */}
            {[0, 25, 50, 75, 100].map((v) => (
              <g key={v}>
                <line
                  x1={padL}
                  y1={yAt(v)}
                  x2={W - padR}
                  y2={yAt(v)}
                  stroke="currentColor"
                  strokeOpacity={v === 0 ? 0.14 : 0.06}
                />
                <text
                  x={padL - 10}
                  y={yAt(v) + 4}
                  textAnchor="end"
                  fontSize="10.5"
                  className="fill-[#6d8288] dark:fill-[#8ea5aa] tabular-nums"
                >
                  {v}
                </text>
              </g>
            ))}

            {/* Y-axis label */}
            <text
              x={16}
              y={padT + plotH / 2}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="500"
              transform={`rotate(-90 16 ${padT + plotH / 2})`}
              className="fill-[#5e7379] dark:fill-[#9cb2b7]"
            >
              Health score
            </text>

            {/* X-axis ticks */}
            {[0, 30, 60, 90, 120, 150, 180].map((d) => (
              <g key={d}>
                <line
                  x1={xAt(d)}
                  y1={H - padB}
                  x2={xAt(d)}
                  y2={H - padB + 4}
                  stroke="currentColor"
                  strokeOpacity="0.18"
                />
                <text
                  x={xAt(d)}
                  y={H - padB + 17}
                  textAnchor="middle"
                  fontSize="10.5"
                  className="fill-[#6d8288] dark:fill-[#8ea5aa] tabular-nums"
                >
                  {d === 0 ? 'Now' : d === 180 ? '180d+' : `${d}d`}
                </text>
              </g>
            ))}

            {/* X-axis label */}
            <text
              x={padL + plotW / 2}
              y={H - 8}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="500"
              className="fill-[#5e7379] dark:fill-[#9cb2b7]"
            >
              Days until contract renewal
            </text>

            {/* Client Bubbles */}
            {metrics.map((m) => {
              const cx = xAt(m.renewalDays);
              const cy = yAt(m.score);
              const r = rAt(m.client.retainerValue);
              const isHover = hoveredId === m.client.id;
              const fill = tierColor(m.tier);
              // Place label below bubble when near top edge so it never clips or collides with 30d window tag
              const placeBelow = m.score >= 82;
              const labelY = placeBelow ? cy + r + 14 : cy - r - 7;
              const labelAnchor = m.renewalDays >= 165 ? 'end' : m.renewalDays <= 10 ? 'start' : 'middle';
              const labelX = m.renewalDays >= 165 ? cx + r * 0.4 : m.renewalDays <= 10 ? cx - r * 0.4 : cx;

              return (
                <g
                  key={m.client.id}
                  className="cursor-pointer"
                  opacity={hoveredId && !isHover ? 0.34 : 1}
                  style={{ transition: 'opacity 150ms ease' }}
                  onMouseEnter={() => setHoveredId(m.client.id)}
                  onClick={() => onOpenClient(m.client.id)}
                >
                  {isHover && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={r + 5}
                      fill="none"
                      stroke={fill}
                      strokeOpacity="0.38"
                      strokeWidth="2"
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill={fill}
                    fillOpacity="0.86"
                    stroke="#ffffff"
                    strokeWidth={isHover ? 2.5 : 1.75}
                  />
                  <text
                    x={cx}
                    y={cy + 3.5}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="#ffffff"
                    className="pointer-events-none tabular-nums"
                  >
                    {m.score}
                  </text>
                  <text
                    x={labelX}
                    y={labelY}
                    textAnchor={labelAnchor}
                    fontSize="10.5"
                    fontWeight={isHover ? 700 : 600}
                    className="fill-[#1c3036] dark:fill-[#e4ecef] pointer-events-none"
                  >
                    {m.client.name.split(' ')[0]}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Prioritized Risk Signal Ledger */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center p-0.5 rounded-full bg-black/[0.04] dark:bg-white/[0.07]">
            {(
              [
                { id: 'all', label: `All (${metrics.length})` },
                { id: 'flagged', label: `Flagged (${metrics.filter((m) => m.flags.length > 0).length})` },
                { id: 'renewal', label: `Renewing ≤ 45d (${metrics.filter((m) => m.renewalDays <= 45).length})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1 rounded-full text-[12px] font-semibold cursor-pointer whitespace-nowrap ${
                  filter === f.id
                    ? 'bg-[#0F766E] text-white'
                    : 'text-[#52686e] dark:text-[#b4c6ca]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">
            Sorted lowest health first
          </span>
        </div>

        <div className="glass-inner rounded-[20px] p-4 sm:p-5 overflow-x-auto reditus-scroll">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
                <th className="pb-2.5 pr-3 font-medium">Account</th>
                <th className="pb-2.5 pr-3 font-medium">Health</th>
                <th className="pb-2.5 pr-3 font-medium">Risk signals</th>
                <th className="pb-2.5 pr-3 text-right font-medium">Overdue</th>
                <th className="pb-2.5 pr-3 text-right font-medium">Margin</th>
                <th className="pb-2.5 pr-3 text-right font-medium">Renewal</th>
                <th className="pb-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#5e7379] dark:text-[#9cb2b7]">
                    No accounts match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr
                    key={m.client.id}
                    className="hover:bg-white/30 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-[#111e22] dark:text-white">
                        {m.client.name}
                      </div>
                      <div className="text-[11px] text-[#6d8288] dark:text-[#8ea5aa]">
                        {m.client.accountManager} · {formatCompactINR(m.client.retainerValue)}/mo
                      </div>
                    </td>
                    <td className="py-3 pr-3 tabular-nums">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-semibold ${
                            m.tier === 'Healthy'
                              ? 'text-[#0F766E] dark:text-[#45D1C2]'
                              : m.tier === 'Watch'
                                ? 'text-[#D97706] dark:text-[#F6B95E]'
                                : 'text-[#C83E2B] dark:text-[#F88373]'
                          }`}
                        >
                          {m.score}
                        </span>
                        <span className="text-[11.5px] text-[#6d8288] dark:text-[#8ea5aa]">
                          {m.tier}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      {m.flags.length === 0 ? (
                        <span className="text-[12px] text-[#0F766E] dark:text-[#45D1C2]">
                          No active risks
                        </span>
                      ) : (
                        <div className="text-[12px] text-[#42585e] dark:text-[#c7d5d9]">
                          {m.flags.join(' · ')}
                        </div>
                      )}
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums">
                      {m.overdueAmount > 0 ? (
                        <span className="font-semibold text-[#C83E2B] dark:text-[#F88373]">
                          {formatCurrency(m.overdueAmount, 0)}
                        </span>
                      ) : (
                        <span className="text-[#6d8288]">—</span>
                      )}
                    </td>
                    <td
                      className={`py-3 pr-3 text-right tabular-nums font-semibold ${
                        m.marginPct < 35
                          ? 'text-[#B45309] dark:text-[#F6B95E]'
                          : 'text-[#0F766E] dark:text-[#45D1C2]'
                      }`}
                    >
                      {m.marginPct.toFixed(0)}%
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums text-[12.5px] text-[#52686e] dark:text-[#b4c6ca]">
                      {m.renewalDays <= 0 ? 'Due now' : `in ${m.renewalDays}d`}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenClient(m.client.id)}
                        className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#0F766E] dark:text-[#45D1C2] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Review
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
