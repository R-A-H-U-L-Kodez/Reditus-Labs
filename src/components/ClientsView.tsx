import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Mail,
  Phone,
  Globe,
  FileText,
  MessageSquare,
  Calendar,
  Search,
  UserCheck,
  CheckCircle2,
} from 'lucide-react';
import { CLIENT_STATUS_STYLES, ClientRecord } from '../data/clientsData';
import { STATUS_PILL_STYLES } from '../data/billingData';
import { formatCurrency } from '../data/financeData';

interface ClientsViewProps {
  clients: ClientRecord[];
  onUpdateClients: React.Dispatch<React.SetStateAction<ClientRecord[]>>;
}

export const ClientsView: React.FC<ClientsViewProps> = ({ clients, onUpdateClients }) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [commChannel, setCommChannel] = useState<'Meeting' | 'Email' | 'Call' | 'WhatsApp'>('Call');
  const [commText, setCommText] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  const selected = clients.find((c) => c.id === selectedId) || null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q) ||
        c.accountManager.toLowerCase().includes(q) ||
        c.contactName.toLowerCase().includes(q)
    );
  }, [clients, query]);

  const totals = useMemo(() => {
    const retainer = clients.reduce((s, c) => s + c.retainerValue, 0);
    const outstanding = clients.reduce((s, c) => s + c.outstandingBalance, 0);
    const revenue = clients.reduce((s, c) => s + c.totalRevenueYtd, 0);
    const profit = clients.reduce((s, c) => s + (c.totalRevenueYtd - c.deliveryCostYtd), 0);
    return { retainer, outstanding, revenue, avgMargin: revenue > 0 ? (profit / revenue) * 100 : 0 };
  }, [clients]);

  const handleAddComm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !commText.trim()) return;
    onUpdateClients((prev) =>
      prev.map((c) =>
        c.id === selected.id
          ? {
              ...c,
              communications: [
                {
                  id: `cm-${Date.now()}`,
                  date: new Date().toISOString().slice(0, 10),
                  channel: commChannel,
                  summary: commText.trim(),
                  by: selected.accountManager,
                },
                ...c.communications,
              ],
            }
          : c
      )
    );
    setCommText('');
  };

  const handleNoteChange = (nextNote: string) => {
    if (!selected) return;
    onUpdateClients((prev) =>
      prev.map((c) => (c.id === selected.id ? { ...c, internalNotes: nextNote } : c))
    );
    setNoteSaved(true);
    window.setTimeout(() => setNoteSaved(false), 1800);
  };

  // Dedicated Client Profile Page
  if (selected) {
    const profit = selected.totalRevenueYtd - selected.deliveryCostYtd;
    const marginPct = selected.totalRevenueYtd > 0 ? (profit / selected.totalRevenueYtd) * 100 : 0;

    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl glass-pill-nav text-[13px] font-semibold text-[#111e22] dark:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            All Clients
          </button>
          <span
            className={`px-3 py-1 rounded-full text-[12px] font-semibold ${CLIENT_STATUS_STYLES[selected.status]}`}
          >
            {selected.status}
          </span>
        </div>

        {/* Profile Header Card */}
        <section className="glass-surface rounded-[24px] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#0F766E] text-white flex items-center justify-center text-[20px] font-bold shrink-0">
              {selected.name
                .split(' ')
                .slice(0, 2)
                .map((w) => w[0])
                .join('')}
            </div>
            <div>
              <h2 className="text-[24px] font-semibold text-[#111e22] dark:text-white leading-tight">
                {selected.name}
              </h2>
              <p className="text-[13px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5">
                {selected.industry} · {selected.city} · GSTIN {selected.gstin || '—'}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[#42585e] dark:text-[#b4c6ca] mt-2">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#0F766E]" />
                  {selected.contactName} ({selected.contactRole})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#0F766E]" />
                  {selected.contactEmail || '—'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#0F766E]" />
                  {selected.contactPhone || '—'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#0F766E]" />
                  {selected.website || '—'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-col lg:items-end gap-1 shrink-0">
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">
              <UserCheck className="w-3.5 h-3.5 text-[#0F766E]" />
              Account manager
            </span>
            <span className="text-[14.5px] font-semibold text-[#111e22] dark:text-white">
              {selected.accountManager}
            </span>
          </div>
        </section>

        {/* Financial & Contract KPI Strip */}
        <section className="glass-surface rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
          <div className="p-5">
            <span className="text-[12.5px] text-[#52686e] dark:text-[#a8bcc0]">Retainer value</span>
            <div className="text-[24px] font-semibold tabular-nums text-[#111e22] dark:text-white mt-1">
              {formatCurrency(selected.retainerValue, 0)}
            </div>
            <span className="text-[11.5px] text-[#6d8288]">{selected.billingCycle} billing</span>
          </div>
          <div className="p-5">
            <span className="text-[12.5px] text-[#52686e] dark:text-[#a8bcc0]">Outstanding balance</span>
            <div
              className={`text-[24px] font-semibold tabular-nums mt-1 ${
                selected.outstandingBalance > 0
                  ? 'text-[#B45309] dark:text-[#F6B95E]'
                  : 'text-[#0F766E] dark:text-[#45D1C2]'
              }`}
            >
              {formatCurrency(selected.outstandingBalance, 0)}
            </div>
          </div>
          <div className="p-5">
            <span className="text-[12.5px] text-[#52686e] dark:text-[#a8bcc0]">Client profitability</span>
            <div className="text-[24px] font-semibold tabular-nums text-[#0F766E] dark:text-[#7ccfd5] mt-1">
              {marginPct.toFixed(1)}%
            </div>
            <span className="text-[11.5px] text-[#6d8288] tabular-nums">
              {formatCurrency(profit, 0)} net YTD
            </span>
          </div>
          <div className="p-5">
            <span className="text-[12.5px] text-[#52686e] dark:text-[#a8bcc0]">Renewal date</span>
            <div className="inline-flex items-center gap-1.5 text-[22px] font-semibold tabular-nums text-[#111e22] dark:text-white mt-1">
              <Calendar className="w-4 h-4 text-[#0F766E]" />
              {selected.renewalDate}
            </div>
            <span className="block text-[11.5px] text-[#6d8288] tabular-nums">
              Term: {selected.contractStart} → {selected.contractEnd}
            </span>
          </div>
        </section>

        {/* Detailed 2-Column Sections */}
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
          {/* Left column */}
          <div className="xl:col-span-3 flex flex-col gap-5">
            <section className="glass-surface rounded-[24px] p-5">
              <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white mb-3">
                Active services & contract details
              </h3>
              <div className="flex flex-wrap gap-2 mb-4">
                {selected.activeServices.map((srv) => (
                  <span
                    key={srv}
                    className="px-3 py-1 rounded-full text-[12px] font-semibold bg-[#e6f4f2] text-[#0F766E] dark:bg-[#0F766E]/25 dark:text-[#7ccfd5]"
                  >
                    {srv}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[12.5px]">
                <div className="glass-subcard rounded-xl p-3">
                  <div className="text-[#6d8288]">Revenue YTD</div>
                  <div className="font-semibold tabular-nums text-[#111e22] dark:text-white mt-0.5">
                    {formatCurrency(selected.totalRevenueYtd, 0)}
                  </div>
                </div>
                <div className="glass-subcard rounded-xl p-3">
                  <div className="text-[#6d8288]">Delivery Cost YTD</div>
                  <div className="font-semibold tabular-nums text-[#111e22] dark:text-white mt-0.5">
                    {formatCurrency(selected.deliveryCostYtd, 0)}
                  </div>
                </div>
                <div className="glass-subcard rounded-xl p-3">
                  <div className="text-[#6d8288]">Contract Cycle</div>
                  <div className="font-semibold text-[#111e22] dark:text-white mt-0.5">
                    {selected.billingCycle}
                  </div>
                </div>
              </div>
            </section>

            <section className="glass-surface rounded-[24px] p-5 overflow-x-auto">
              <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white mb-3">
                Invoice & payment history
              </h3>
              {selected.invoices.length === 0 ? (
                <p className="text-[13px] text-[#5e7379]">No invoices issued yet.</p>
              ) : (
                <table className="w-full text-left border-collapse text-[13px] min-w-[420px]">
                  <thead>
                    <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] text-[#60757b]">
                      <th className="pb-2.5 font-medium">Invoice #</th>
                      <th className="pb-2.5 font-medium">Date</th>
                      <th className="pb-2.5 font-medium text-right">Amount</th>
                      <th className="pb-2.5 font-medium text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                    {selected.invoices.map((inv) => (
                      <tr key={inv.number}>
                        <td className="py-3 font-semibold text-[#0F766E] dark:text-[#7ccfd5] tabular-nums">
                          {inv.number}
                        </td>
                        <td className="py-3 tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                          {inv.date}
                        </td>
                        <td className="py-3 text-right tabular-nums font-semibold text-[#111e22] dark:text-white">
                          {formatCurrency(inv.amount, 0)}
                        </td>
                        <td className="py-3 text-right">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${STATUS_PILL_STYLES[inv.status]}`}
                          >
                            {inv.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            <section className="glass-surface rounded-[24px] p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#0F766E]" />
                <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white">
                  Communication history
                </h3>
              </div>
              <form onSubmit={handleAddComm} className="flex flex-col sm:flex-row gap-2">
                <select
                  value={commChannel}
                  onChange={(e) => setCommChannel(e.target.value as typeof commChannel)}
                  className="h-9 px-2.5 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[12.5px] text-[#111e22] dark:text-white"
                >
                  <option value="Call">Call</option>
                  <option value="Meeting">Meeting</option>
                  <option value="Email">Email</option>
                  <option value="WhatsApp">WhatsApp</option>
                </select>
                <input
                  type="text"
                  value={commText}
                  onChange={(e) => setCommText(e.target.value)}
                  placeholder="Add client update..."
                  className="flex-1 h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
                />
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-[#0F766E] text-white text-[12.5px] font-semibold cursor-pointer"
                >
                  Log
                </button>
              </form>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {selected.communications.map((cm) => (
                  <div key={cm.id} className="py-3 text-[13px]">
                    <div className="flex justify-between">
                      <span className="font-semibold text-[#111e22] dark:text-white">
                        {cm.channel} · {cm.by}
                      </span>
                      <span className="text-[11px] tabular-nums text-[#6d8288]">{cm.date}</span>
                    </div>
                    <p className="text-[#4f656b] dark:text-[#b4c6ca] mt-0.5">{cm.summary}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right column */}
          <div className="xl:col-span-2 flex flex-col gap-5">
            <section className="glass-surface rounded-[24px] p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#0F766E]" />
                <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white">
                  Documents & agreements
                </h3>
              </div>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {selected.documents.length === 0 ? (
                  <p className="text-[12.5px] text-[#6d8288]">No agreements uploaded yet.</p>
                ) : (
                  selected.documents.map((doc) => (
                    <div key={doc.id} className="py-3 flex items-center justify-between gap-2 text-[12.5px]">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#111e22] dark:text-white truncate">
                          {doc.title}
                        </div>
                        <div className="text-[11px] text-[#6d8288]">
                          {doc.type} · Updated {doc.updated} · {doc.size}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-lg bg-black/[0.05] dark:bg-white/10 text-[11px] font-semibold text-[#0F766E] dark:text-[#7ccfd5] shrink-0">
                        PDF
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="glass-surface rounded-[24px] p-5 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white">
                  Internal notes
                </h3>
                {noteSaved && (
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#0F766E] dark:text-[#45D1C2]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Saved
                  </span>
                )}
              </div>
              <textarea
                rows={5}
                value={selected.internalNotes}
                onChange={(e) => handleNoteChange(e.target.value)}
                className="w-full p-3 rounded-xl bg-white/80 dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/10 text-[13px] text-[#111e22] dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </section>
          </div>
        </div>
      </div>
    );
  }

  // Client Directory View
  return (
    <div className="flex flex-col gap-5">
      <section className="glass-surface rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Active clients</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#111e22] dark:text-white mt-2">
            {clients.length}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Monthly retainer pool</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#0F766E] dark:text-[#7ccfd5] mt-2">
            {formatCurrency(totals.retainer, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Total outstanding</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#B45309] dark:text-[#F6B95E] mt-2">
            {formatCurrency(totals.outstanding, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Avg client margin</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2] mt-2">
            {totals.avgMargin.toFixed(1)}%
          </span>
        </div>
      </section>

      <section className="glass-surface rounded-[24px] p-5 lg:p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[13px] text-[#5e7379] dark:text-[#9cb2b7]">
            Select any client to open their full profile, agreements, profitability, and communication log.
          </p>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#63787e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search clients..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-white/80 dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/10 text-[13px] text-[#111e22] dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((client) => {
            const margin =
              client.totalRevenueYtd > 0
                ? ((client.totalRevenueYtd - client.deliveryCostYtd) / client.totalRevenueYtd) * 100
                : 0;
            return (
              <button
                key={client.id}
                type="button"
                onClick={() => setSelectedId(client.id)}
                className="text-left glass-subcard rounded-[20px] p-5 hover:border-[#0F766E]/45 transition-all cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                      {client.name}
                    </h3>
                    <span className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">
                      {client.industry} · {client.accountManager}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${CLIENT_STATUS_STYLES[client.status]}`}
                  >
                    {client.status}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08] text-[12px]">
                  <div>
                    <div className="text-[#6d8288]">Retainer</div>
                    <div className="font-semibold tabular-nums text-[#111e22] dark:text-white mt-0.5">
                      {formatCurrency(client.retainerValue, 0)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#6d8288]">Margin</div>
                    <div className="font-semibold tabular-nums text-[#0F766E] dark:text-[#7ccfd5] mt-0.5">
                      {margin.toFixed(0)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[#6d8288]">Renewal</div>
                    <div className="font-semibold tabular-nums text-[#111e22] dark:text-white mt-0.5">
                      {client.renewalDate.slice(5)}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
