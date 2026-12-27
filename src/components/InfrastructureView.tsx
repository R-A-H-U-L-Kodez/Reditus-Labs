import React, { useMemo, useState } from 'react';
import { Calendar, AlertTriangle, Plus, X } from 'lucide-react';
import {
  INFRA_CATEGORY_STYLES,
  INITIAL_INFRA_ITEMS,
  InfraCategory,
  InfraItem,
} from '../data/infraData';
import { formatCurrency } from '../data/financeData';
import { ThemedSelect } from './ThemedSelect';

type InfraTab = 'inventory' | 'calendar' | 'unused';

const SUB_TABS: { id: InfraTab; label: string }[] = [
  { id: 'inventory', label: 'All Services' },
  { id: 'calendar', label: 'Renewal Calendar' },
  { id: 'unused', label: 'Unused & Review' },
];

const CATEGORIES: InfraCategory[] = [
  'Cloud Hosting',
  'Software Subscription',
  'AI Tool',
  'API Usage',
  'Domain & SSL',
];

interface InfrastructureViewProps {
  items?: InfraItem[];
  onUpdateItems?: (items: InfraItem[]) => void;
}

export const InfrastructureView: React.FC<InfrastructureViewProps> = ({
  items: externalItems,
  onUpdateItems,
}) => {
  const [subTab, setSubTab] = useState<InfraTab>('inventory');
  const [localItems, setLocalItems] = useState<InfraItem[]>(INITIAL_INFRA_ITEMS);
  const items = externalItems ?? localItems;
  const setItems = (updater: InfraItem[] | ((prev: InfraItem[]) => InfraItem[])) => {
    const next = typeof updater === 'function' ? updater(items) : updater;
    if (onUpdateItems) onUpdateItems(next);
    else setLocalItems(next);
  };
  const [catFilter, setCatFilter] = useState<'All' | InfraCategory>('All');
  const [addOpen, setAddOpen] = useState(false);

  const [nName, setNName] = useState('');
  const [nProvider, setNProvider] = useState('');
  const [nCat, setNCat] = useState<InfraCategory>('Software Subscription');
  const [nCost, setNCost] = useState('');
  const [nClient, setNClient] = useState('');
  const [nRecov, setNRecov] = useState('0');

  const summary = useMemo(() => {
    const active = items.filter((i) => i.status !== 'Cancelled');
    const monthlyTotal = active.reduce((s, i) => s + i.monthlyCost, 0);
    const recoverable = active.reduce((s, i) => s + (i.monthlyCost * i.recoverablePct) / 100, 0);
    const unusedItems = active.filter((i) => i.unused);
    const unusedSavings = unusedItems.reduce((s, i) => s + i.monthlyCost, 0);
    return { monthlyTotal, recoverable, netCost: monthlyTotal - recoverable, unusedCount: unusedItems.length, unusedSavings };
  }, [items]);

  const filtered = useMemo(() => {
    const list = catFilter === 'All' ? items : items.filter((i) => i.category === catFilter);
    return [...list].sort((a, b) => {
      if (a.status === 'Cancelled' && b.status !== 'Cancelled') return 1;
      if (a.status !== 'Cancelled' && b.status === 'Cancelled') return -1;
      return b.monthlyCost - a.monthlyCost;
    });
  }, [items, catFilter]);

  const handleToggleCancel = (id: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? { ...i, status: i.status === 'Cancelled' ? 'Active' : 'Cancelled' }
          : i
      )
    );
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cost = Math.max(0, Number(nCost) || 0);
    if (!nName.trim() || cost <= 0) return;
    setItems((prev) => [
      {
        id: `inf-${Date.now()}`,
        name: nName.trim(),
        provider: nProvider.trim() || 'Provider',
        category: nCat,
        monthlyCost: cost,
        billingCycle: 'Monthly',
        renewalDate: '2027-01-28',
        clientAllocated: nClient.trim() || undefined,
        recoverablePct: Math.min(100, Math.max(0, Number(nRecov) || 0)),
        seatsUsed: 1,
        seatsTotal: 1,
        unused: false,
        status: 'Active',
      },
      ...prev,
    ]);
    setAddOpen(false);
    setNName('');
    setNProvider('');
    setNCost('');
    setNClient('');
    setNRecov('0');
  };

  const byRenewal = useMemo(
    () =>
      [...items].sort((a, b) => {
        if (a.status === 'Cancelled' && b.status !== 'Cancelled') return 1;
        if (a.status !== 'Cancelled' && b.status === 'Cancelled') return -1;
        return a.renewalDate.localeCompare(b.renewalDate);
      }),
    [items]
  );
  const unusedList = useMemo(
    () => items.filter((i) => i.unused && i.status !== 'Cancelled'),
    [items]
  );

  return (
    <div className="flex flex-col gap-5">
      <section className="glass-panel rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Monthly recurring infra</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#111e22] dark:text-white mt-2">
            {formatCurrency(summary.monthlyTotal, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Client cost recovery</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2] mt-2">
            {formatCurrency(Math.round(summary.recoverable), 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Net internal infra cost</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#0F766E] dark:text-[#7ccfd5] mt-2">
            {formatCurrency(Math.round(summary.netCost), 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Potential unused savings</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#B45309] dark:text-[#F6B95E] mt-2">
            {formatCurrency(summary.unusedSavings, 0)}{' '}
            <span className="text-[12px] font-normal text-[#6d8288]">({summary.unusedCount} tools)</span>
          </span>
        </div>
      </section>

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
                      : 'text-[#42585e] dark:text-[#b4c6ca]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Subscription
          </button>
        </div>

        {subTab === 'inventory' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 flex-wrap">
              {(['All', ...CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`px-3 py-1 rounded-full text-[12px] font-semibold cursor-pointer ${
                    catFilter === cat
                      ? 'bg-[#171B1E] text-white dark:bg-white dark:text-[#111e22]'
                      : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#42585e] dark:text-[#b4c6ca]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="glass-inner rounded-[20px] p-5 overflow-x-auto reditus-scroll">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] text-[#60757b]">
                    <th className="pb-3 font-medium">Service</th>
                    <th className="pb-3 font-medium">Category</th>
                    <th className="pb-3 font-medium">Client Allocation</th>
                    <th className="pb-3 font-medium">Seats</th>
                    <th className="pb-3 font-medium">Renewal</th>
                    <th className="pb-3 font-medium text-right">Monthly Cost</th>
                    <th className="pb-3 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-[#5e7379] dark:text-[#9cb2b7]">
                        No services in this category.{' '}
                        <button
                          type="button"
                          onClick={() => setCatFilter('All')}
                          className="font-semibold text-[#0F766E] dark:text-[#45D1C2] hover:underline cursor-pointer"
                        >
                          Show all
                        </button>
                      </td>
                    </tr>
                  ) : (
                  filtered.map((item) => (
                    <tr key={item.id} className={item.status === 'Cancelled' ? 'opacity-55' : ''}>
                      <td className="py-3.5 pr-3">
                        <div className="font-semibold text-[#111e22] dark:text-white">{item.name}</div>
                        <div className="text-[11.5px] text-[#6d8288]">{item.provider} · {item.billingCycle}</div>
                      </td>
                      <td className="py-3.5 pr-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${INFRA_CATEGORY_STYLES[item.category]}`}>
                          {item.category}
                        </span>
                      </td>
                      <td className="py-3.5 pr-3 text-[12.5px]">
                        {item.clientAllocated ? (
                          <div>
                            <div className="font-medium text-[#111e22] dark:text-white">{item.clientAllocated}</div>
                            <div className="text-[11px] text-[#0F766E] dark:text-[#45D1C2]">{item.recoverablePct}% recoverable</div>
                          </div>
                        ) : (
                          <span className="text-[#6d8288]">Internal</span>
                        )}
                      </td>
                      <td className="py-3.5 pr-3 tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                        {item.seatsUsed}/{item.seatsTotal}
                      </td>
                      <td className="py-3.5 pr-3 tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                        {item.renewalDate}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#111e22] dark:text-white">
                        {formatCurrency(item.monthlyCost, 0)}
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleCancel(item.id)}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                            item.status === 'Cancelled'
                              ? 'bg-[#eceeef] text-[#272c30] dark:bg-[#1e2022] dark:text-[#eef0f2]'
                              : item.status === 'Review'
                                ? 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]'
                                : 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]'
                          }`}
                        >
                          {item.status}
                        </button>
                      </td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {subTab === 'calendar' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {byRenewal.map((item) => (
              <div key={item.id} className="glass-inner rounded-[20px] p-4 flex items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#0F766E]/12 text-[#0F766E] dark:text-[#7ccfd5] flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-[13.5px] text-[#111e22] dark:text-white truncate">{item.name}</div>
                    <div className="text-[11.5px] text-[#6d8288] tabular-nums">Renews {item.renewalDate}</div>
                  </div>
                </div>
                <span className="tabular-nums font-semibold text-[#111e22] dark:text-white shrink-0">
                  {formatCurrency(item.monthlyCost, 0)}
                </span>
              </div>
            ))}
          </div>
        )}

        {subTab === 'unused' && (
          unusedList.length === 0 ? (
            <div className="glass-inner rounded-[20px] p-10 text-center">
              <p className="text-[14px] font-semibold text-[#111e22] dark:text-white">
                No unused tools flagged
              </p>
              <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7] mt-1">
                All active cloud and SaaS subscriptions are in use.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {unusedList.map((item) => (
                <div key={item.id} className="glass-inner rounded-[20px] p-5 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-[#B45309] dark:text-[#F6B95E] shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-[#111e22] dark:text-white">{item.name}</h4>
                      <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                        Only {item.seatsUsed} of {item.seatsTotal} seats active · {formatCurrency(item.monthlyCost, 0)}/mo
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleCancel(item.id)}
                    className="px-3 py-1.5 rounded-xl bg-[#B45309] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {item.status === 'Cancelled' ? 'Restore' : 'Cancel'}
                  </button>
                </div>
              ))}
            </div>
          )
        )}
      </section>

      {addOpen && (
        <div className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setAddOpen(false)}>
          <form onSubmit={handleAdd} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-[24px] bg-white/95 dark:bg-[#142228]/95 border border-white dark:border-white/10 shadow-2xl p-6 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-semibold text-[#111e22] dark:text-white">Add subscription / infra</h3>
              <button type="button" onClick={() => setAddOpen(false)} className="cursor-pointer"><X className="w-4 h-4 text-[#5b7177]" /></button>
            </div>
            <input type="text" required value={nName} onChange={(e) => setNName(e.target.value)} placeholder="Tool or service name" className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
            <div className="grid grid-cols-2 gap-2.5">
              <input type="text" value={nProvider} onChange={(e) => setNProvider(e.target.value)} placeholder="Provider" className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
              <ThemedSelect<InfraCategory>
                value={nCat}
                onChange={setNCat}
                ariaLabel="Infrastructure category"
                triggerClassName="rounded-lg text-[12.5px]"
                options={CATEGORIES.map((c) => ({ value: c, label: c }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input type="number" required min={1} value={nCost} onChange={(e) => setNCost(e.target.value)} placeholder="Monthly cost (₹)" className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white" />
              <input type="number" min={0} max={100} value={nRecov} onChange={(e) => setNRecov(e.target.value)} placeholder="Recoverable %" className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white" />
            </div>
            <input type="text" value={nClient} onChange={(e) => setNClient(e.target.value)} placeholder="Allocated client (optional)" className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
            <button type="submit" className="h-10 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium cursor-pointer">Save</button>
          </form>
        </div>
      )}
    </div>
  );
};
