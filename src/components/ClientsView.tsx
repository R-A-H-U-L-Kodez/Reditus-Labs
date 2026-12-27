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
  Plus,
  X,
  Handshake,
  Download,
  Printer,
} from 'lucide-react';
import { CLIENT_STATUS_STYLES, ClientRecord } from '../data/clientsData';
import {
  BillingInvoice,
  INITIAL_QUOTATIONS,
  QuotationItem,
  STATUS_PILL_STYLES,
  computeInvoiceTotals,
} from '../data/billingData';
import { formatCurrency } from '../data/financeData';
import { ProjectRecord } from '../data/projectsData';
import { ThemedCombobox, ThemedSelect } from './ThemedSelect';
import { ClientHealthRadar, computeClientHealth } from './ClientHealthRadar';

interface ClientsViewProps {
  clients: ClientRecord[];
  billingInvoices?: BillingInvoice[];
  projects?: ProjectRecord[];
  onUpdateClients: React.Dispatch<React.SetStateAction<ClientRecord[]>>;
}

const PROPOSAL_STATUS_PILLS: Record<QuotationItem['status'], string> = {
  Draft: 'bg-black/[0.06] text-[#2b4046] dark:bg-white/10 dark:text-[#d8e6e9]',
  Sent: 'bg-[#EBF4F4] text-[#2A9D8F] dark:bg-[#162C30] dark:text-[#8AD3CF]',
  Approved: 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]',
  Converted: 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]',
};

export const ClientsView: React.FC<ClientsViewProps> = ({
  clients,
  billingInvoices,
  projects = [],
  onUpdateClients,
}) => {
  const [activeSection, setActiveSection] = useState<'clients' | 'radar' | 'proposals'>('clients');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [commChannel, setCommChannel] = useState<'Meeting' | 'Email' | 'Call' | 'WhatsApp'>('Call');
  const [commText, setCommText] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  // Proposals state
  const [proposals, setProposals] = useState<QuotationItem[]>(INITIAL_QUOTATIONS);
  const [proposalFilter, setProposalFilter] = useState<'All' | QuotationItem['status']>('All');
  const [proposalModalOpen, setProposalModalOpen] = useState(false);
  const [pClient, setPClient] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pAmount, setPAmount] = useState('');
  const [pTaxPct, setPTaxPct] = useState('18');
  const [pValidUntil, setPValidUntil] = useState('2027-01-31');
  const [pSummary, setPSummary] = useState('');
  const [statementModalOpen, setStatementModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const rawSelected = clients.find((c) => c.id === selectedId) || null;
  const selected = useMemo(() => {
    if (!rawSelected || !billingInvoices) return rawSelected;
    const matchedLive = billingInvoices
      .filter((bi) => bi.client.toLowerCase() === rawSelected.name.toLowerCase())
      .map((bi) => {
        const total = computeInvoiceTotals(bi).total;
        const mappedStatus: ClientRecord['invoices'][number]['status'] =
          bi.status === 'Paid'
            ? 'Paid'
            : bi.status === 'Overdue'
              ? 'Overdue'
              : bi.status === 'Partially paid'
                ? 'Partially paid'
                : 'Sent';
        return {
          number: bi.number,
          date: bi.issueDate,
          amount: total,
          paidAmount: bi.paidAmount,
          status: mappedStatus,
        };
      });
    if (matchedLive.length === 0) return rawSelected;
    const liveNumbers = new Set(matchedLive.map((m) => m.number));
    const extras = rawSelected.invoices.filter((inv) => !liveNumbers.has(inv.number));
    const mergedInvoices = [...matchedLive, ...extras];
    const outstanding = matchedLive.reduce((s, m) => s + Math.max(0, m.amount - m.paidAmount), 0);
    return {
      ...rawSelected,
      invoices: mergedInvoices.map(({ number, date, amount, status }) => ({
        number,
        date,
        amount,
        status,
      })),
      outstandingBalance: outstanding,
    };
  }, [rawSelected, billingInvoices]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q) ||
        c.accountManager.toLowerCase().includes(q) ||
        c.contactName.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.contactEmail.toLowerCase().includes(q) ||
        c.status.toLowerCase().includes(q)
    );
  }, [clients, query]);

  const totals = useMemo(() => {
    const retainer = clients.reduce((s, c) => s + c.retainerValue, 0);
    const outstanding = clients.reduce((s, c) => s + c.outstandingBalance, 0);
    const revenue = clients.reduce((s, c) => s + c.totalRevenueYtd, 0);
    const profit = clients.reduce((s, c) => s + (c.totalRevenueYtd - c.deliveryCostYtd), 0);
    return { retainer, outstanding, revenue, avgMargin: revenue > 0 ? (profit / revenue) * 100 : 0 };
  }, [clients]);

  const healthById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeClientHealth>>();
    for (const c of clients) {
      map.set(c.id, computeClientHealth(c, billingInvoices ?? [], projects));
    }
    return map;
  }, [billingInvoices, clients, projects]);

  const flaggedCount = useMemo(
    () => Array.from(healthById.values()).filter((h) => h.flags.length > 0).length,
    [healthById]
  );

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

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2800);
  };

  const openProposalModalFor = (client?: ClientRecord) => {
    setPClient(client ? client.name : '');
    setPEmail(client ? client.contactEmail : '');
    setPAmount('');
    setPTaxPct('18');
    setPValidUntil('2027-01-31');
    setPSummary('');
    setProposalModalOpen(true);
  };

  const handleCreateProposal = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(pAmount);
    if (!pClient.trim() || !numericAmount || numericAmount <= 0) return;
    const nextNum = 1024 + proposals.length;
    const created: QuotationItem = {
      id: `qt-${Date.now()}`,
      number: `QT-${nextNum}`,
      client: pClient.trim(),
      clientEmail: pEmail.trim(),
      validUntil: pValidUntil || '2027-01-31',
      amount: Math.round(numericAmount),
      taxPct: Math.max(0, Number(pTaxPct) || 0),
      summary: pSummary.trim() || 'Software development & AI automation scope',
      status: 'Draft',
    };
    setProposals((prev) => [created, ...prev]);
    setProposalModalOpen(false);
    flashNotice(`Proposal ${created.number} created for ${created.client}.`);
  };

  const handleAdvanceProposal = (id: string, nextStatus: QuotationItem['status']) => {
    setProposals((prev) =>
      prev.map((q) => (q.id === id ? { ...q, status: nextStatus } : q))
    );
    const found = proposals.find((q) => q.id === id);
    if (found) flashNotice(`${found.number} marked as ${nextStatus}.`);
  };

  const handleExportClientStatementCsv = (client: ClientRecord) => {
    const rows = [
      ['Client Account Statement', client.name, client.gstin ? `GSTIN ${client.gstin}` : ''],
      ['Invoice #', 'Date', 'Amount (INR)', 'Status'],
      ...client.invoices.map((inv) => [inv.number, inv.date, String(inv.amount), inv.status]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `client-statement-${client.name.toLowerCase().replace(/\s+/g, '-')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    flashNotice(`Exported statement CSV for ${client.name}.`);
  };

  const filteredProposals = useMemo(() => {
    const q = query.trim().toLowerCase();
    return proposals.filter((item) => {
      if (proposalFilter !== 'All' && item.status !== proposalFilter) return false;
      if (!q) return true;
      return (
        item.number.toLowerCase().includes(q) ||
        item.client.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q)
      );
    });
  }, [proposals, proposalFilter, query]);

  const proposalTotals = useMemo(() => {
    const active = proposals.filter((q) => q.status !== 'Converted');
    const totalPipeline = active.reduce(
      (s, q) => s + q.amount + Math.round((q.amount * q.taxPct) / 100),
      0
    );
    const approvedCount = proposals.filter((q) => q.status === 'Approved').length;
    return { count: proposals.length, totalPipeline, approvedCount };
  }, [proposals]);

  const renderProposalModal = () =>
    proposalModalOpen ? (
      <div
        className="fixed inset-0 z-50 bg-black/35 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={() => setProposalModalOpen(false)}
      >
        <form
          onSubmit={handleCreateProposal}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-[24px] bg-white/95 dark:bg-[#17252a]/95 backdrop-blur-xl border border-white dark:border-white/10 shadow-2xl p-6 flex flex-col gap-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[18px] font-semibold text-[#111e22] dark:text-white">
              New proposal / estimate
            </h3>
            <button
              type="button"
              aria-label="Close proposal dialog"
              onClick={() => setProposalModalOpen(false)}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#52686e] hover:bg-black/[0.06] dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Client / Prospect name
            </label>
            <ThemedCombobox
              required
              value={pClient}
              onChange={(val) => {
                setPClient(val);
                const match = clients.find((c) => c.name.toLowerCase() === val.toLowerCase());
                if (match && !pEmail) setPEmail(match.contactEmail);
              }}
              suggestions={clients.map((c) => c.name)}
              placeholder="e.g. Kestrel Dynamics or new prospect"
            />
          </div>

          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Contact email
            </label>
            <input
              type="email"
              value={pEmail}
              onChange={(e) => setPEmail(e.target.value)}
              placeholder="billing@company.in"
              className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/40"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                Base amount (₹)
              </label>
              <input
                type="number"
                required
                min={1}
                value={pAmount}
                onChange={(e) => setPAmount(e.target.value)}
                placeholder="350000"
                className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/40"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                GST (%)
              </label>
              <input
                type="number"
                min={0}
                max={28}
                value={pTaxPct}
                onChange={(e) => setPTaxPct(e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Valid until
            </label>
            <input
              type="date"
              value={pValidUntil}
              onChange={(e) => setPValidUntil(e.target.value)}
              className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/40"
            />
          </div>

          <div>
            <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
              Scope summary
            </label>
            <textarea
              rows={3}
              value={pSummary}
              onChange={(e) => setPSummary(e.target.value)}
              placeholder="e.g. Custom React portal & AI workflow automation"
              className="w-full p-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-[#0F766E]/40"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="submit"
              className="flex-1 h-10 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium cursor-pointer"
            >
              Create Proposal
            </button>
            <button
              type="button"
              onClick={() => setProposalModalOpen(false)}
              className="h-10 px-4 rounded-xl bg-black/[0.05] dark:bg-white/10 text-[#111e22] dark:text-white text-[13px] font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    ) : null;

  // Dedicated Client Profile Page
  if (selected) {
    const profit = selected.totalRevenueYtd - selected.deliveryCostYtd;
    const marginPct = selected.totalRevenueYtd > 0 ? (profit / selected.totalRevenueYtd) * 100 : 0;
    const clientProposals = proposals.filter(
      (q) => q.client.toLowerCase() === selected.name.toLowerCase()
    );

    return (
      <div className="flex flex-col gap-5">
        {notice && (
          <div role="status" className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0F766E] text-white text-[13px] font-medium shadow-md">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {notice}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl glass-pill text-[13px] font-semibold text-[#111e22] dark:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            All Clients
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStatementModalOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[12.5px] font-medium transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              View Statement
            </button>
            <span
              className={`px-3 py-1 rounded-full text-[12px] font-semibold ${CLIENT_STATUS_STYLES[selected.status]}`}
            >
              {selected.status}
            </span>
          </div>
        </div>

        {/* Profile Header Card */}
        <section className="glass-panel rounded-[24px] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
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
        <section className="glass-panel rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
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
            <section className="glass-panel rounded-[24px] p-5">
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
                <div className="glass-inner rounded-xl p-3">
                  <div className="text-[#6d8288]">Revenue YTD</div>
                  <div className="font-semibold tabular-nums text-[#111e22] dark:text-white mt-0.5">
                    {formatCurrency(selected.totalRevenueYtd, 0)}
                  </div>
                </div>
                <div className="glass-inner rounded-xl p-3">
                  <div className="text-[#6d8288]">Delivery Cost YTD</div>
                  <div className="font-semibold tabular-nums text-[#111e22] dark:text-white mt-0.5">
                    {formatCurrency(selected.deliveryCostYtd, 0)}
                  </div>
                </div>
                <div className="glass-inner rounded-xl p-3">
                  <div className="text-[#6d8288]">Contract Cycle</div>
                  <div className="font-semibold text-[#111e22] dark:text-white mt-0.5">
                    {selected.billingCycle}
                  </div>
                </div>
              </div>
            </section>

            <section className="glass-panel rounded-[24px] p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white">
                  Invoice & payment history
                </h3>
                <button
                  type="button"
                  onClick={() => setStatementModalOpen(true)}
                  className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[#e6f4f2] text-[#0F766E] dark:bg-[#0F766E]/25 dark:text-[#7ccfd5] text-[11.5px] font-semibold hover:opacity-85 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  View Statement
                </button>
              </div>
              {selected.invoices.length === 0 ? (
                <p className="text-[13px] text-[#5e7379]">No invoices issued yet.</p>
              ) : (
                <div className="overflow-x-auto reditus-scroll">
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
                </div>
              )}
            </section>

            <section className="glass-panel rounded-[24px] p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#0F766E]" />
                <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white">
                  Communication history
                </h3>
              </div>
              <form onSubmit={handleAddComm} className="flex flex-col sm:flex-row gap-2">
                <div className="sm:w-[136px] shrink-0">
                  <ThemedSelect<typeof commChannel>
                    value={commChannel}
                    onChange={setCommChannel}
                    ariaLabel="Communication channel"
                    triggerClassName="text-[12.5px]"
                    options={[
                      { value: 'Call', label: 'Call' },
                      { value: 'Meeting', label: 'Meeting' },
                      { value: 'Email', label: 'Email' },
                      { value: 'WhatsApp', label: 'WhatsApp' },
                    ]}
                  />
                </div>
                <input
                  type="text"
                  value={commText}
                  onChange={(e) => setCommText(e.target.value)}
                  placeholder="Add client update..."
                  className="flex-1 h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
                />
                <button
                  type="submit"
                  className="h-9 px-4 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[12.5px] font-medium cursor-pointer"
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
            <section className="glass-panel rounded-[24px] p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Handshake className="w-4 h-4 text-[#0F766E]" />
                  <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white">
                    Proposals & estimates
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => openProposalModalFor(selected)}
                  className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[11.5px] font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New
                </button>
              </div>
              {clientProposals.length === 0 ? (
                <p className="text-[12.5px] text-[#6d8288]">
                  No proposals drafted for {selected.name} yet.
                </p>
              ) : (
                <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {clientProposals.map((q) => {
                    const gross = q.amount + Math.round((q.amount * q.taxPct) / 100);
                    return (
                      <div key={q.id} className="py-3 flex flex-col gap-1.5 text-[12.5px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#0F766E] dark:text-[#7ccfd5] tabular-nums">
                            {q.number}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${PROPOSAL_STATUS_PILLS[q.status]}`}>
                            {q.status}
                          </span>
                        </div>
                        <p className="text-[#42585e] dark:text-[#b4c6ca] leading-snug">
                          {q.summary}
                        </p>
                        <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#6d8288] tabular-nums">
                          <span>Valid {q.validUntil}</span>
                          <span className="font-semibold text-[#111e22] dark:text-white">
                            {formatCurrency(gross, 0)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="glass-panel rounded-[24px] p-5 flex flex-col gap-3">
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

            <section className="glass-panel rounded-[24px] p-5 flex flex-col gap-2.5">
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
        {renderProposalModal()}
        {statementModalOpen && (() => {
          const totalInvoiced = selected.invoices.reduce((s, inv) => s + inv.amount, 0);
          const totalCollected = Math.max(0, totalInvoiced - selected.outstandingBalance);
          return (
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
                    Client Statement · {selected.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleExportClientStatementCsv(selected)}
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
                      aria-label="Close client statement"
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
                        Bengaluru, KA · GSTIN 29AABCR8842M1Z6
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[19px] font-bold tracking-tight text-[#0F766E]">
                        ACCOUNT STATEMENT
                      </div>
                      <div className="text-[13px] font-semibold mt-0.5">{selected.name}</div>
                      <div className="text-[12px] text-[#52525B]">
                        {selected.gstin ? `GSTIN ${selected.gstin}` : selected.city}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px]">
                    <div className="rounded-xl bg-[#f4f8f7] border border-black/[0.05] p-3">
                      <div className="text-[#5e7379]">Total invoiced</div>
                      <div className="text-[15px] font-semibold tabular-nums text-[#111e22] mt-0.5">
                        {formatCurrency(totalInvoiced, 0)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#f4f8f7] border border-black/[0.05] p-3">
                      <div className="text-[#5e7379]">Collected</div>
                      <div className="text-[15px] font-semibold tabular-nums text-[#0F766E] mt-0.5">
                        {formatCurrency(totalCollected, 0)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#f4f8f7] border border-black/[0.05] p-3">
                      <div className="text-[#5e7379]">Outstanding</div>
                      <div
                        className={`text-[15px] font-semibold tabular-nums mt-0.5 ${
                          selected.outstandingBalance > 0 ? 'text-[#B45309]' : 'text-[#0F766E]'
                        }`}
                      >
                        {formatCurrency(selected.outstandingBalance, 0)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#f4f8f7] border border-black/[0.05] p-3">
                      <div className="text-[#5e7379]">Retainer value</div>
                      <div className="text-[15px] font-semibold tabular-nums text-[#111e22] mt-0.5">
                        {formatCurrency(selected.retainerValue, 0)}
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[#5e7379] mb-2">
                      Invoices
                    </h4>
                    {selected.invoices.length === 0 ? (
                      <p className="text-[13px] text-[#5e7379] py-2">No invoices issued yet.</p>
                    ) : (
                      <table className="w-full text-left border-collapse text-[13px] min-w-[420px]">
                        <thead>
                          <tr className="border-y border-black/10 text-[11.5px] font-semibold text-[#52525B]">
                            <th className="py-2.5 pr-3">Invoice #</th>
                            <th className="py-2.5 pr-3">Date</th>
                            <th className="py-2.5 pr-3 text-right">Amount</th>
                            <th className="py-2.5 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.06]">
                          {selected.invoices.map((inv) => (
                            <tr key={inv.number}>
                              <td className="py-3 pr-3 font-semibold text-[#0F766E] tabular-nums">
                                {inv.number}
                              </td>
                              <td className="py-3 pr-3 tabular-nums text-[#52686e]">{inv.date}</td>
                              <td className="py-3 pr-3 text-right tabular-nums font-semibold text-[#111e22]">
                                {formatCurrency(inv.amount, 0)}
                              </td>
                              <td className="py-3 text-right">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_PILL_STYLES[inv.status]}`}
                                >
                                  {inv.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>

                  <div className="pt-3 border-t border-black/10 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#5e7379]">
                    <span>{selected.contactEmail || selected.name}</span>
                    <span>
                      Term: {selected.contractStart} → {selected.contractEnd} · Renewal {selected.renewalDate}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    );
  }

  // Client Directory + Proposals & Estimates View
  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <div role="status" className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0F766E] text-white text-[13px] font-medium shadow-md">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      <section className="glass-panel rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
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
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Open proposal value</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2] mt-2">
            {formatCurrency(proposalTotals.totalPipeline, 0)}
          </span>
          <span className="text-[11.5px] text-[#6d8288] mt-1 tabular-nums">
            {proposalTotals.approvedCount} approved · {totals.avgMargin.toFixed(1)}% avg margin
          </span>
        </div>
      </section>

      <section className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-black/[0.045] dark:bg-white/[0.07] w-fit overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveSection('clients')}
              className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeSection === 'clients'
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'text-[#42585e] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
              }`}
            >
              Clients ({clients.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('radar')}
              className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeSection === 'radar'
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'text-[#42585e] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
              }`}
            >
              Health Radar{flaggedCount > 0 ? ` (${flaggedCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('proposals')}
              className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeSection === 'proposals'
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'text-[#42585e] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
              }`}
            >
              Proposals & Estimates ({proposals.length})
            </button>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
            {activeSection !== 'radar' && (
              <div className="relative flex-1 sm:flex-initial sm:w-60">
                <Search className="w-4 h-4 text-[#63787e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={activeSection === 'clients' ? 'Search clients...' : 'Search proposals...'}
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-white/80 dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/10 text-[13px] text-[#111e22] dark:text-white"
                />
              </div>
            )}
            {activeSection === 'proposals' && (
              <button
                type="button"
                onClick={() => openProposalModalFor()}
                className="h-9 px-3.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                New Proposal
              </button>
            )}
          </div>
        </div>

        {activeSection === 'radar' ? (
          <ClientHealthRadar
            clients={clients}
            billingInvoices={billingInvoices ?? []}
            projects={projects}
            onOpenClient={(clientId) => setSelectedId(clientId)}
          />
        ) : activeSection === 'clients' ? (
          <>
            <p className="text-[13px] text-[#5e7379] dark:text-[#9cb2b7]">
              Select any client to open their full profile, agreements, proposals, profitability, and communication log.
            </p>
            {filtered.length === 0 ? (
              <div className="py-10 text-center text-[13px] text-[#5e7379] dark:text-[#9cb2b7]">
                <p>No clients match your search.</p>
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="mt-2 font-semibold text-[#0F766E] dark:text-[#45D1C2] hover:underline cursor-pointer"
                >
                  Clear search
                </button>
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map((client) => {
                const health = healthById.get(client.id);
                const margin =
                  client.totalRevenueYtd > 0
                    ? ((client.totalRevenueYtd - client.deliveryCostYtd) / client.totalRevenueYtd) * 100
                    : 0;
                return (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => setSelectedId(client.id)}
                    className="text-left glass-inner rounded-[20px] p-5 hover:border-[#0F766E]/45 transition-all cursor-pointer flex flex-col justify-between gap-4"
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
                    {health && (
                      <div className="flex items-center justify-between gap-2 text-[11.5px] tabular-nums -my-1">
                        <span
                          className={`font-semibold ${
                            health.tier === 'Healthy'
                              ? 'text-[#0F766E] dark:text-[#45D1C2]'
                              : 'text-[#B45309] dark:text-[#F6B95E]'
                          }`}
                        >
                          Health {health.score}/100
                        </span>
                        <span className="text-[#6d8288] dark:text-[#8ea5aa] truncate">
                          {health.flags.length === 0 ? 'No risk flags' : health.flags[0]}
                        </span>
                      </div>
                    )}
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
            )}
          </>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Draft', 'Sent', 'Approved', 'Converted'] as const).map((status) => {
                const count =
                  status === 'All'
                    ? proposals.length
                    : proposals.filter((q) => q.status === status).length;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setProposalFilter(status)}
                    className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                      proposalFilter === status
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-black/[0.045] dark:bg-white/[0.07] text-[#42585e] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
                    }`}
                  >
                    {status} ({count})
                  </button>
                );
              })}
            </div>

            <div className="overflow-x-auto reditus-scroll">
              {filteredProposals.length === 0 ? (
                <p className="text-[13px] text-[#5e7379] dark:text-[#9cb2b7] py-6 text-center">
                  No proposals match your filter.
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-[13px] min-w-[700px]">
                  <thead>
                    <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] text-[#60757b]">
                      <th className="pb-2.5 pr-3 font-medium">Quote #</th>
                      <th className="pb-2.5 pr-3 font-medium">Client</th>
                      <th className="pb-2.5 pr-3 font-medium">Scope Summary</th>
                      <th className="pb-2.5 pr-3 font-medium">Valid Until</th>
                      <th className="pb-2.5 pr-3 font-medium text-right">Amount (incl. GST)</th>
                      <th className="pb-2.5 pr-3 font-medium text-right">Status</th>
                      <th className="pb-2.5 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                    {filteredProposals.map((q) => {
                      const gross = q.amount + Math.round((q.amount * q.taxPct) / 100);
                      return (
                        <tr key={q.id}>
                          <td className="py-3.5 pr-3 font-semibold text-[#0F766E] dark:text-[#7ccfd5] tabular-nums whitespace-nowrap">
                            {q.number}
                          </td>
                          <td className="py-3.5 pr-3">
                            <div className="font-semibold text-[#111e22] dark:text-white">
                              {q.client}
                            </div>
                            <div className="text-[11.5px] text-[#6d8288]">
                              {q.clientEmail || '—'}
                            </div>
                          </td>
                          <td className="py-3.5 pr-3 text-[#42585e] dark:text-[#b4c6ca] max-w-[260px]">
                            {q.summary}
                          </td>
                          <td className="py-3.5 pr-3 tabular-nums text-[#52686e] dark:text-[#b4c6ca] whitespace-nowrap">
                            {q.validUntil}
                          </td>
                          <td className="py-3.5 pr-3 text-right tabular-nums font-semibold text-[#111e22] dark:text-white whitespace-nowrap">
                            {formatCurrency(gross, 0)}
                          </td>
                          <td className="py-3.5 pr-3 text-right">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${PROPOSAL_STATUS_PILLS[q.status]}`}
                            >
                              {q.status}
                            </span>
                          </td>
                          <td className="py-3.5 text-right whitespace-nowrap">
                            {q.status === 'Draft' && (
                              <button
                                type="button"
                                onClick={() => handleAdvanceProposal(q.id, 'Sent')}
                                className="px-2.5 py-1 rounded-lg bg-[#EBF4F4] text-[#0F766E] dark:bg-[#162C30] dark:text-[#7ccfd5] text-[11.5px] font-semibold cursor-pointer hover:opacity-85"
                              >
                                Send
                              </button>
                            )}
                            {q.status === 'Sent' && (
                              <button
                                type="button"
                                onClick={() => handleAdvanceProposal(q.id, 'Approved')}
                                className="px-2.5 py-1 rounded-lg bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2] text-[11.5px] font-semibold cursor-pointer hover:opacity-85"
                              >
                                Mark Approved
                              </button>
                            )}
                            {q.status === 'Approved' && (
                              <button
                                type="button"
                                onClick={() => handleAdvanceProposal(q.id, 'Converted')}
                                className="px-2.5 py-1 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[11.5px] font-medium cursor-pointer"
                              >
                                Convert
                              </button>
                            )}
                            {q.status === 'Converted' && (
                              <span className="text-[11.5px] text-[#6d8288]">Completed</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </section>

      {renderProposalModal()}
    </div>
  );
};
