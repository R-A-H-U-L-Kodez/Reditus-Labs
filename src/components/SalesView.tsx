import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  ChevronRight,
  ChevronLeft,
  UserPlus,
  CheckCircle2,
  CalendarClock,
  X,
  TrendingUp,
  MessageSquare,
} from 'lucide-react';
import {
  ActivePipelineStage,
  DealItem,
  DealStage,
  INITIAL_DEALS,
  LEAD_SOURCES,
  LeadSource,
  PIPELINE_STAGES,
  PROPOSAL_STATUS_STYLES,
  SALES_REPS,
} from '../data/crmData';
import { formatCurrency, formatCompactINR } from '../data/financeData';
import { ThemedSelect } from './ThemedSelect';
import { loadLocalState, saveLocalSlice } from '../lib/localStore';

type SalesTab = 'pipeline' | 'list' | 'forecast' | 'lost' | 'analytics';

const SUB_TABS: { id: SalesTab; label: string }[] = [
  { id: 'pipeline', label: 'Board' },
  { id: 'list', label: 'Deals' },
  { id: 'forecast', label: 'Deal Outlook' },
  { id: 'lost', label: 'Lost Deals' },
  { id: 'analytics', label: 'Win Rates' },
];

interface SalesViewProps {
  onConvertToClient?: (deal: DealItem) => void;
}

export const SalesView: React.FC<SalesViewProps> = ({ onConvertToClient }) => {
  const [subTab, setSubTab] = useState<SalesTab>('pipeline');
  const [deals, setDealsState] = useState<DealItem[]>(() =>
    loadLocalState('crmDeals', INITIAL_DEALS)
  );
  const setDeals = (updater: DealItem[] | ((prev: DealItem[]) => DealItem[])) => {
    setDealsState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveLocalSlice('crmDeals', next);
      return next;
    });
  };
  const [query, setQuery] = useState('');
  const [repFilter, setRepFilter] = useState<string>('All');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [newDealOpen, setNewDealOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Activity note input
  const [activityType, setActivityType] = useState<'Meeting' | 'Call' | 'Email' | 'Proposal'>('Call');
  const [activitySummary, setActivitySummary] = useState('');

  // New deal form
  const [ndCompany, setNdCompany] = useState('');
  const [ndContact, setNdContact] = useState('');
  const [ndEmail, setNdEmail] = useState('');
  const [ndValue, setNdValue] = useState('');
  const [ndSource, setNdSource] = useState<LeadSource>('Inbound');
  const [ndRep, setNdRep] = useState(SALES_REPS[0]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((c) => (c === msg ? null : c)), 3200);
  };

  const selectedDeal = deals.find((d) => d.id === selectedDealId) || null;

  const filteredDeals = useMemo(() => {
    const q = query.trim().toLowerCase();
    return deals.filter((d) => {
      if (repFilter !== 'All' && d.rep !== repFilter) return false;
      if (!q) return true;
      return (
        d.company.toLowerCase().includes(q) ||
        d.contactName.toLowerCase().includes(q) ||
        d.source.toLowerCase().includes(q) ||
        d.rep.toLowerCase().includes(q)
      );
    });
  }, [deals, query, repFilter]);

  const metrics = useMemo(() => {
    const openDeals = deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
    const wonDeals = deals.filter((d) => d.stage === 'Won');
    const lostDeals = deals.filter((d) => d.stage === 'Lost');
    const pipelineValue = openDeals.reduce((s, d) => s + d.value, 0);
    const weightedForecast = openDeals.reduce((s, d) => s + (d.value * d.probability) / 100, 0);
    const wonValue = wonDeals.reduce((s, d) => s + d.value, 0);
    const winRate =
      wonDeals.length + lostDeals.length > 0
        ? (wonDeals.length / (wonDeals.length + lostDeals.length)) * 100
        : 0;
    return { pipelineValue, weightedForecast, wonValue, winRate, wonCount: wonDeals.length, lostCount: lostDeals.length };
  }, [deals]);

  const moveDealStage = (dealId: string, nextStage: DealStage) => {
    const stageMeta = PIPELINE_STAGES.find((s) => s.id === nextStage);
    setDeals((prev) =>
      prev.map((d) =>
        d.id === dealId
          ? {
              ...d,
              stage: nextStage,
              probability: nextStage === 'Lost' ? 0 : stageMeta ? stageMeta.defaultProb : d.probability,
              lostReason: nextStage === 'Lost' ? d.lostReason || 'Marked lost from pipeline' : d.lostReason,
            }
          : d
      )
    );
  };

  const stepStage = (deal: DealItem, dir: -1 | 1) => {
    const idx = PIPELINE_STAGES.findIndex((s) => s.id === deal.stage);
    if (idx === -1) return;
    const target = PIPELINE_STAGES[idx + dir];
    if (target) moveDealStage(deal.id, target.id);
  };

  const handleConvertDeal = (deal: DealItem) => {
    setDeals((prev) =>
      prev.map((d) => (d.id === deal.id ? { ...d, convertedClientId: `cl-conv-${Date.now()}` } : d))
    );
    onConvertToClient?.(deal);
    showNotice(`${deal.company} converted to an active client in Clients.`);
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeal || !activitySummary.trim()) return;
    const entry = {
      id: `act-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      type: activityType,
      summary: activitySummary.trim(),
      by: selectedDeal.rep,
    };
    setDeals((prev) =>
      prev.map((d) => (d.id === selectedDeal.id ? { ...d, activities: [entry, ...d.activities] } : d))
    );
    setActivitySummary('');
  };

  const handleCreateDeal = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.max(0, Number(ndValue) || 0);
    if (!ndCompany.trim() || val <= 0) return;
    const created: DealItem = {
      id: `dl-${Date.now()}`,
      company: ndCompany.trim(),
      contactName: ndContact.trim() || 'Primary Contact',
      contactEmail: ndEmail.trim(),
      value: val,
      probability: 20,
      stage: 'New',
      source: ndSource,
      rep: ndRep,
      nextFollowUp: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      proposalStatus: 'Not sent',
      notes: 'New lead added via CRM pipeline.',
      activities: [],
    };
    setDeals((prev) => [created, ...prev]);
    setNewDealOpen(false);
    setNdCompany('');
    setNdContact('');
    setNdEmail('');
    setNdValue('');
    showNotice(`Added ${created.company} to New stage.`);
  };

  const toggleFollowUp = (dealId: string) => {
    setDeals((prev) =>
      prev.map((d) => (d.id === dealId ? { ...d, followUpDone: !d.followUpDone } : d))
    );
  };

  const lostDeals = useMemo(
    () => filteredDeals.filter((d) => d.stage === 'Lost'),
    [filteredDeals]
  );
  const lostByReason = useMemo(() => {
    const map: Record<string, { count: number; value: number }> = {};
    for (const d of lostDeals) {
      const r = d.lostReason || 'Other';
      if (!map[r]) map[r] = { count: 0, value: 0 };
      map[r].count += 1;
      map[r].value += d.value;
    }
    return Object.entries(map).sort((a, b) => b[1].value - a[1].value);
  }, [lostDeals]);

  const repPerformance = useMemo(() => {
    return SALES_REPS.map((rep) => {
      const rDeals = deals.filter((d) => d.rep === rep);
      const won = rDeals.filter((d) => d.stage === 'Won');
      const open = rDeals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
      return {
        rep,
        openValue: open.reduce((s, d) => s + d.value, 0),
        wonValue: won.reduce((s, d) => s + d.value, 0),
        count: rDeals.length,
        wonCount: won.length,
      };
    }).sort((a, b) => b.wonValue - a.wonValue || b.openValue - a.openValue);
  }, [deals]);

  const sourceBreakdown = useMemo(() => {
    return LEAD_SOURCES.map((src) => {
      const sDeals = deals.filter((d) => d.source === src);
      return {
        source: src,
        count: sDeals.length,
        value: sDeals.reduce((s, d) => s + d.value, 0),
      };
    }).sort((a, b) => b.value - a.value);
  }, [deals]);

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-[#0F766E] text-white text-[13px] font-medium shadow-md"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <section className="glass-panel rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Active pipeline</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#111e22] dark:text-white tabular-nums mt-2">
            {formatCurrency(metrics.pipelineValue, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Weighted forecast</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#0F766E] dark:text-[#7ccfd5] tabular-nums mt-2">
            {formatCurrency(Math.round(metrics.weightedForecast), 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Won deals</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#0F766E] dark:text-[#45D1C2] tabular-nums mt-2">
            {formatCurrency(metrics.wonValue, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Win rate</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#111e22] dark:text-white tabular-nums mt-2">
            {metrics.winRate.toFixed(0)}%{' '}
            <span className="text-[12px] font-medium text-[#5e7379] dark:text-[#9cb2b7]">
              ({metrics.wonCount}W / {metrics.lostCount}L)
            </span>
          </span>
        </div>
      </section>

      {/* Main Workspace */}
      <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col gap-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
          <div className="overflow-x-auto reditus-scroll">
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-black/[0.04] dark:bg-white/[0.06]">
              {SUB_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    subTab === t.id
                      ? 'bg-[#0F766E] text-white shadow-sm'
                      : 'text-[#42585e] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <div className="min-w-[168px]">
              <ThemedSelect
                value={repFilter}
                onChange={setRepFilter}
                ariaLabel="Filter by sales representative"
                triggerClassName="text-[12.5px]"
                options={[
                  { value: 'All', label: 'All reps' },
                  ...SALES_REPS.map((r) => ({ value: r, label: r })),
                ]}
              />
            </div>
            <button
              type="button"
              onClick={() => setNewDealOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Lead
            </button>
          </div>
        </div>

        {/* Sub-tab 1: Kanban Sales Pipeline (matching attached visual reference) */}
        {subTab === 'pipeline' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5 items-start">
            {PIPELINE_STAGES.map((stage) => {
              const stageDeals = filteredDeals.filter((d) => d.stage === stage.id);
              const stageSum = stageDeals.reduce((s, d) => s + d.value, 0);
              return (
                <div
                  key={stage.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedId) {
                      moveDealStage(draggedId, stage.id as ActivePipelineStage);
                      setDraggedId(null);
                    }
                  }}
                  className="rounded-[20px] bg-black/[0.04] dark:bg-[#0d1114]/90 border border-black/[0.05] dark:border-white/[0.08] p-3 flex flex-col gap-3 min-h-[260px]"
                >
                  {/* Colored Stage Bar matching reference screenshot */}
                  <div
                    className="h-1.5 w-full rounded-full"
                    style={{ backgroundColor: stage.barColor }}
                  />
                  <div className="flex items-baseline justify-between gap-2 px-0.5">
                    <span className="text-[14.5px] font-semibold text-[#111e22] dark:text-white">
                      {stage.label}
                    </span>
                    <span className="text-[11.5px] font-medium tabular-nums text-[#5e7379] dark:text-[#9cb2b7]">
                      {formatCompactINR(stageSum)}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {stageDeals.map((deal) => (
                      <div
                        key={deal.id}
                        draggable
                        onDragStart={() => setDraggedId(deal.id)}
                        onClick={() => setSelectedDealId(deal.id)}
                        className="rounded-2xl bg-white/85 dark:bg-[#191f23] border border-white dark:border-white/[0.08] p-3.5 shadow-sm hover:border-[#0F766E]/45 transition-all cursor-pointer flex flex-col gap-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[13.5px] font-semibold text-[#111e22] dark:text-white leading-snug">
                            {deal.company}
                          </span>
                          <span className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/10 text-[#52686e] dark:text-[#b4c6ca] tabular-nums shrink-0">
                            {deal.probability}%
                          </span>
                        </div>
                        <div className="text-[14px] font-semibold tabular-nums text-[#0F766E] dark:text-[#7ccfd5]">
                          {formatCurrency(deal.value, 0)}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-[#63787e] dark:text-[#9ab0b5]">
                          <span className="truncate">{deal.rep.split(' ')[0]} · {deal.source}</span>
                          <div
                            className="inline-flex items-center gap-0.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {stage.id !== 'New' && (
                              <button
                                type="button"
                                aria-label="Move back"
                                onClick={() => stepStage(deal, -1)}
                                className="w-5 h-5 rounded flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {stage.id !== 'Won' && (
                              <button
                                type="button"
                                aria-label="Advance stage"
                                onClick={() => stepStage(deal, 1)}
                                className="w-5 h-5 rounded flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        {deal.stage === 'Won' && (
                          <button
                            type="button"
                            disabled={Boolean(deal.convertedClientId)}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleConvertDeal(deal);
                            }}
                            className="mt-1 inline-flex items-center justify-center gap-1 h-7 rounded-lg bg-[#0F766E] hover:bg-[#0c605a] disabled:bg-[#0F766E]/20 disabled:text-[#0F766E] dark:disabled:text-[#45D1C2] text-white text-[11.5px] font-semibold cursor-pointer"
                          >
                            <UserPlus className="w-3 h-3" />
                            {deal.convertedClientId ? 'Converted' : 'Convert to Client'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Sub-tab 2: Leads & Proposals Table */}
        {subTab === 'list' && (
          <div className="flex flex-col gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#63787e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search company, contact, source..."
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-white/80 dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/10 text-[13px] text-[#111e22] dark:text-white"
              />
            </div>
            <div className="glass-inner rounded-[20px] p-5 overflow-x-auto reditus-scroll">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
                    <th className="pb-3 font-medium">Company & Contact</th>
                    <th className="pb-3 font-medium">Stage & Prob</th>
                    <th className="pb-3 font-medium">Source / Rep</th>
                    <th className="pb-3 font-medium">Proposal</th>
                    <th className="pb-3 font-medium">Follow-up</th>
                    <th className="pb-3 font-medium text-right">Deal Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
                  {filteredDeals.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-[#5e7379] dark:text-[#9cb2b7]">
                        <p>No deals match your filters.</p>
                        <button
                          type="button"
                          onClick={() => {
                            setQuery('');
                            setRepFilter('All');
                          }}
                          className="mt-2 font-semibold text-[#0F766E] dark:text-[#45D1C2] hover:underline cursor-pointer"
                        >
                          Reset filters
                        </button>
                      </td>
                    </tr>
                  ) : (
                  filteredDeals.map((d) => (
                    <tr
                      key={d.id}
                      onClick={() => setSelectedDealId(d.id)}
                      className="hover:bg-white/35 dark:hover:bg-white/[0.04] cursor-pointer"
                    >
                      <td className="py-3.5 pr-3">
                        <div className="font-semibold text-[#111e22] dark:text-white">{d.company}</div>
                        <div className="text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                          {d.contactName} · {d.contactEmail || '—'}
                        </div>
                      </td>
                      <td className="py-3.5 pr-3">
                        <span className="font-medium text-[#111e22] dark:text-white">{d.stage}</span>
                        <span className="text-[11.5px] text-[#6d8288] ml-1.5 tabular-nums">{d.probability}%</span>
                      </td>
                      <td className="py-3.5 pr-3">
                        <div className="text-[#111e22] dark:text-white">{d.rep}</div>
                        <div className="text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7]">{d.source}</div>
                      </td>
                      <td className="py-3.5 pr-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${
                            PROPOSAL_STATUS_STYLES[d.proposalStatus || 'Not sent']
                          }`}
                        >
                          {d.proposalStatus || 'Not sent'}
                        </span>
                      </td>
                      <td className="py-3.5 pr-3 tabular-nums" onClick={(e) => e.stopPropagation()}>
                        {d.nextFollowUp !== '—' ? (
                          <button
                            type="button"
                            onClick={() => toggleFollowUp(d.id)}
                            className={`inline-flex items-center gap-1.5 text-[12px] font-medium cursor-pointer ${
                              d.followUpDone
                                ? 'text-[#0F766E] dark:text-[#45D1C2] line-through opacity-75'
                                : 'text-[#0F766E] dark:text-[#7ccfd5]'
                            }`}
                          >
                            <CalendarClock className="w-3.5 h-3.5" />
                            {d.nextFollowUp}
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3.5 text-right tabular-nums font-semibold text-[#111e22] dark:text-white">
                        {formatCurrency(d.value, 0)}
                      </td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Sub-tab 3: Sales Forecasting */}
        {subTab === 'forecast' && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
            <div className="lg:col-span-3 glass-inner rounded-[20px] p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#0F766E] dark:text-[#7ccfd5]" />
                <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                  Weighted forecast by stage
                </h3>
              </div>
              <div className="flex flex-col gap-3.5">
                {PIPELINE_STAGES.filter((s) => s.id !== 'Won').map((s) => {
                  const stageDeals = deals.filter((d) => d.stage === s.id);
                  const gross = stageDeals.reduce((sum, d) => sum + d.value, 0);
                  const weighted = stageDeals.reduce((sum, d) => sum + (d.value * d.probability) / 100, 0);
                  const widthPct = metrics.pipelineValue > 0 ? (gross / metrics.pipelineValue) * 100 : 0;
                  return (
                    <div key={s.id} className="flex flex-col gap-1.5">
                      <div className="flex justify-between text-[13px]">
                        <span className="font-semibold text-[#111e22] dark:text-white">
                          {s.label}{' '}
                          <span className="text-[11.5px] font-normal text-[#6d8288]">
                            ({stageDeals.length} deals)
                          </span>
                        </span>
                        <span className="tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                          Weighted{' '}
                          <strong className="text-[#0F766E] dark:text-[#7ccfd5]">
                            {formatCurrency(Math.round(weighted), 0)}
                          </strong>{' '}
                          / {formatCurrency(gross, 0)}
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-black/[0.05] dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.max(4, widthPct)}%`, backgroundColor: s.barColor }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="lg:col-span-2 glass-inner rounded-[20px] p-5 flex flex-col gap-3 justify-center">
              <span className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                90-Day Expected Revenue (Won + Weighted)
              </span>
              <div className="text-[32px] font-semibold tracking-[-0.03em] text-[#0F766E] dark:text-[#7ccfd5] tabular-nums">
                {formatCurrency(Math.round(metrics.wonValue + metrics.weightedForecast), 0)}
              </div>
              <p className="text-[12.5px] text-[#52686e] dark:text-[#b4c6ca]">
                Combines {formatCurrency(metrics.wonValue, 0)} in closed-won contracts with{' '}
                {formatCurrency(Math.round(metrics.weightedForecast), 0)} in probability-adjusted active pipeline.
              </p>
            </div>
          </div>
        )}

        {/* Sub-tab 4: Lost Deal Analysis */}
        {subTab === 'lost' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="glass-inner rounded-[20px] p-5 flex flex-col gap-4">
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                Lost revenue by reason
              </h3>
              <div className="flex flex-col gap-3">
                {lostByReason.length === 0 ? (
                  <p className="py-6 text-center text-[13px] text-[#5e7379] dark:text-[#9cb2b7]">
                    No lost deals match your current filter.
                  </p>
                ) : (
                  lostByReason.map(([reason, info]) => {
                    const totalLost = lostDeals.reduce((s, d) => s + d.value, 0) || 1;
                    const pct = (info.value / totalLost) * 100;
                    return (
                      <div key={reason} className="flex flex-col gap-1">
                        <div className="flex justify-between text-[13px]">
                          <span className="font-medium text-[#111e22] dark:text-white">
                            {reason} <span className="text-[#6d8288]">({info.count})</span>
                          </span>
                          <span className="tabular-nums font-semibold text-[#B45309] dark:text-[#F6B95E]">
                            {formatCurrency(info.value, 0)}
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-black/[0.05] dark:bg-white/10 overflow-hidden">
                          <div className="h-full rounded-full bg-[#D97706]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
            <div className="glass-inner rounded-[20px] p-5 overflow-x-auto">
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white mb-3">
                Lost deals log
              </h3>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
                {lostDeals.length === 0 ? (
                  <p className="py-6 text-center text-[13px] text-[#5e7379] dark:text-[#9cb2b7]">
                    No lost deals recorded for this filter.
                  </p>
                ) : (
                  lostDeals.map((d) => (
                    <div key={d.id} className="py-3 flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-[#111e22] dark:text-white">{d.company}</div>
                        <div className="text-[12px] text-[#B45309] dark:text-[#F6B95E]">{d.lostReason}</div>
                        <div className="text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7]">{d.notes}</div>
                      </div>
                      <span className="tabular-nums font-semibold text-[#111e22] dark:text-white shrink-0">
                        {formatCurrency(d.value, 0)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Sub-tab 5: Sales Performance Analytics */}
        {subTab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="glass-inner rounded-[20px] p-5 overflow-x-auto">
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white mb-3">
                Representative leaderboard
              </h3>
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] text-[#60757b]">
                    <th className="pb-2.5 font-medium">Rep</th>
                    <th className="pb-2.5 font-medium text-right">Deals</th>
                    <th className="pb-2.5 font-medium text-right">Open Pipeline</th>
                    <th className="pb-2.5 font-medium text-right">Closed Won</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {repPerformance.map((r) => (
                    <tr key={r.rep}>
                      <td className="py-3 font-semibold text-[#111e22] dark:text-white">{r.rep}</td>
                      <td className="py-3 text-right tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                        {r.count} ({r.wonCount}W)
                      </td>
                      <td className="py-3 text-right tabular-nums text-[#111e22] dark:text-white">
                        {formatCurrency(r.openValue, 0)}
                      </td>
                      <td className="py-3 text-right tabular-nums font-semibold text-[#0F766E] dark:text-[#45D1C2]">
                        {formatCurrency(r.wonValue, 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="glass-inner rounded-[20px] p-5">
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white mb-3">
                Lead source breakdown
              </h3>
              <div className="flex flex-col gap-3">
                {sourceBreakdown.map((sb) => {
                  const totalAll = deals.reduce((s, d) => s + d.value, 0) || 1;
                  const pct = (sb.value / totalAll) * 100;
                  return (
                    <div key={sb.source} className="flex flex-col gap-1">
                      <div className="flex justify-between text-[13px]">
                        <span className="font-medium text-[#111e22] dark:text-white">
                          {sb.source} <span className="text-[#6d8288]">· {sb.count} leads</span>
                        </span>
                        <span className="tabular-nums font-semibold text-[#0F766E] dark:text-[#7ccfd5]">
                          {formatCurrency(sb.value, 0)}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-black/[0.05] dark:bg-white/10 overflow-hidden">
                        <div className="h-full rounded-full bg-[#0F766E]" style={{ width: `${Math.max(4, pct)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Deal Detail & Communication History Modal */}
      {selectedDeal && (
        <div
          className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedDealId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto reditus-scroll rounded-[24px] bg-white/95 dark:bg-[#142228]/95 backdrop-blur-xl border border-white dark:border-white/10 shadow-2xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[20px] font-semibold text-[#111e22] dark:text-white">
                  {selectedDeal.company}
                </h3>
                <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                  {selectedDeal.contactName} · {selectedDeal.contactEmail || 'No email'} · {selectedDeal.source}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close deal detail"
                onClick={() => setSelectedDealId(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#5b7177] hover:bg-black/[0.05] dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-[12.5px]">
              <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.05] p-3">
                <div className="text-[#6d8288]">Deal value</div>
                <div className="text-[16px] font-semibold tabular-nums text-[#0F766E] dark:text-[#7ccfd5] mt-0.5">
                  {formatCurrency(selectedDeal.value, 0)}
                </div>
              </div>
              <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.05] p-3">
                <div className="text-[#6d8288]">Stage</div>
                <ThemedSelect<DealStage>
                  value={selectedDeal.stage}
                  onChange={(next) => moveDealStage(selectedDeal.id, next)}
                  ariaLabel="Update deal stage"
                  variant="ghost"
                  className="mt-0.5"
                  options={(['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'] as DealStage[]).map(
                    (st) => ({ value: st, label: st })
                  )}
                />
              </div>
              <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.05] p-3">
                <div className="text-[#6d8288]">Win probability</div>
                <div className="text-[16px] font-semibold tabular-nums text-[#111e22] dark:text-white mt-0.5">
                  {selectedDeal.probability}%
                </div>
              </div>
            </div>

            <p className="text-[13px] text-[#3e545a] dark:text-[#b8ccd0]">{selectedDeal.notes}</p>

            <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-3 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#111e22] dark:text-white">
                <MessageSquare className="w-4 h-4 text-[#0F766E]" />
                Meeting & communication history
              </div>
              <form onSubmit={handleAddActivity} className="flex flex-col sm:flex-row gap-2">
                <div className="sm:w-[132px] shrink-0">
                  <ThemedSelect<typeof activityType>
                    value={activityType}
                    onChange={setActivityType}
                    ariaLabel="Activity type"
                    triggerClassName="rounded-lg text-[12.5px]"
                    options={[
                      { value: 'Call', label: 'Call' },
                      { value: 'Meeting', label: 'Meeting' },
                      { value: 'Email', label: 'Email' },
                      { value: 'Proposal', label: 'Proposal' },
                    ]}
                  />
                </div>
                <input
                  type="text"
                  value={activitySummary}
                  onChange={(e) => setActivitySummary(e.target.value)}
                  placeholder="Log meeting note or call recap..."
                  className="flex-1 h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
                />
                <button
                  type="submit"
                  className="h-9 px-4 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[12.5px] font-medium cursor-pointer"
                >
                  Log
                </button>
              </form>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06] max-h-44 overflow-y-auto reditus-scroll">
                {selectedDeal.activities.length === 0 ? (
                  <p className="text-[12.5px] text-[#6d8288] py-2">No activities logged yet.</p>
                ) : (
                  selectedDeal.activities.map((a) => (
                    <div key={a.id} className="py-2.5 text-[12.5px]">
                      <div className="flex justify-between">
                        <span className="font-semibold text-[#111e22] dark:text-white">{a.type} · {a.by}</span>
                        <span className="text-[11px] tabular-nums text-[#6d8288]">{a.date}</span>
                      </div>
                      <p className="text-[#4f656b] dark:text-[#b4c6ca] mt-0.5">{a.summary}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Lead Modal */}
      {newDealOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setNewDealOpen(false)}
        >
          <form
            onSubmit={handleCreateDeal}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[24px] bg-white/95 dark:bg-[#142228]/95 backdrop-blur-xl border border-white dark:border-white/10 shadow-2xl p-6 flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-semibold text-[#111e22] dark:text-white">Add new lead</h3>
              <button type="button" onClick={() => setNewDealOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4 text-[#5b7177]" />
              </button>
            </div>
            <input
              type="text"
              required
              value={ndCompany}
              onChange={(e) => setNdCompany(e.target.value)}
              placeholder="Company name"
              className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={ndContact}
                onChange={(e) => setNdContact(e.target.value)}
                placeholder="Contact name"
                className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
              />
              <input
                type="email"
                value={ndEmail}
                onChange={(e) => setNdEmail(e.target.value)}
                placeholder="Email"
                className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
              />
            </div>
            <input
              type="number"
              required
              min={1}
              value={ndValue}
              onChange={(e) => setNdValue(e.target.value)}
              placeholder="Estimated deal value (₹)"
              className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <ThemedSelect<LeadSource>
                value={ndSource}
                onChange={setNdSource}
                ariaLabel="Lead source"
                triggerClassName="rounded-lg"
                options={LEAD_SOURCES.map((s) => ({ value: s, label: s }))}
              />
              <ThemedSelect
                value={ndRep}
                onChange={setNdRep}
                ariaLabel="Assigned sales rep"
                triggerClassName="rounded-lg"
                options={SALES_REPS.map((r) => ({ value: r, label: r }))}
              />
            </div>
            <button
              type="submit"
              className="h-10 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium cursor-pointer"
            >
              Create Lead
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
