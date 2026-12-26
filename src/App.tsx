import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  Bell,
  Moon,
  Sun,
  X,
  CheckCircle2,
  Clock,
  Menu,
  PanelLeftOpen,
} from 'lucide-react';
import {
  NavTab,
  TrendPeriod,
  TransactionItem,
  NotificationItem,
  ACCOUNT_LABELS,
  INITIAL_TRANSACTIONS,
  INITIAL_NOTIFICATIONS,
  formatCurrency,
} from './data/financeData';
import { INITIAL_CLIENTS, ClientRecord } from './data/clientsData';
import { DealItem } from './data/crmData';
import { BrandMark, UserAvatar } from './components/BrandMark';
import { GroupedNavBar } from './components/GroupedNavBar';
import { KpiStrip } from './components/KpiStrip';
import { BalanceTrendCard } from './components/BalanceTrendCard';
import { ProfitAllocationCard } from './components/ProfitAllocationCard';
import { TransactionHistoryCard, MerchantBadge } from './components/TransactionHistoryCard';
import { SpendingBreakdownCard } from './components/SpendingBreakdownCard';
import { InsightsCard } from './components/InsightsCard';
import { BusinessOperationsRow } from './components/BusinessOperationsRow';
import { AnalyticsView } from './components/AnalyticsView';
import { AccountingView } from './components/AccountingView';
import { InvoicesView } from './components/InvoicesView';
import { PaymentsView } from './components/PaymentsView';
import { SalesView } from './components/SalesView';
import { ClientsView } from './components/ClientsView';
import { ProposalsView } from './components/ProposalsView';
import { ProjectsView } from './components/ProjectsView';
import { ExpensesView } from './components/ExpensesView';
import { InfrastructureView } from './components/InfrastructureView';
import { PartnersView } from './components/PartnersView';
import { ReportsView } from './components/ReportsView';
import { DocumentsView } from './components/DocumentsView';
import { SettingsView } from './components/SettingsView';
import { SilkBackground, UiThemeMode } from './components/SilkBackground';

const PAGE_META: Record<NavTab, { heading: string; subtitle: string | null }> = {
  Dashboard: { heading: 'Dashboard', subtitle: 'Company operating command center for software delivery, AI automation, and revenue.' },
  Analytics: { heading: 'Analytics', subtitle: 'Engineering velocity, automation margins, MRR, and operational trends.' },
  Accounting: { heading: 'Accounting', subtitle: 'Double-entry ledger, GST compliance, and financial control center.' },
  Invoices: { heading: 'Invoices & Billing', subtitle: 'Milestone billing, SaaS retainers, and client invoicing.' },
  Payments: { heading: 'Payments', subtitle: 'Client collections, contractor payouts, aging, and bank reconciliation.' },
  Expenses: { heading: 'Expenses', subtitle: 'Engineering payroll, cloud & AI API spend, vendors, and budgets.' },
  Sales: { heading: 'CRM & Sales Pipeline', subtitle: 'Track custom dev and AI automation leads, proposals, and weighted forecasts.' },
  Clients: { heading: 'Client Management', subtitle: 'Active engineering retainers, SLAs, agreements, and account profitability.' },
  Proposals: { heading: 'Proposals & Estimates', subtitle: 'Track software build and AI automation scopes from draft to kickoff.' },
  Projects: { heading: 'Projects & Delivery', subtitle: 'Manage sprints, AI pipelines, billable hours, milestones, and margins.' },
  Infra: { heading: 'Infrastructure & AI Stack', subtitle: 'Cloud hosting, LLM APIs, vector databases, dev tools, and client cost recovery.' },
  Documents: { heading: 'Documents', subtitle: 'MSAs, technical SOWs, proposals, invoices, receipts, and version history.' },
  Partners: { heading: 'Partner Management', subtitle: 'Founding equity, profit entitlements, reserves, and settlements.' },
  Reports: { heading: 'Reports & Analytics', subtitle: 'Filter by date and export financial, sales, and delivery reports.' },
  Settings: { heading: 'Settings & Administration', subtitle: 'Company profile, RBAC permissions, accounting defaults, integrations, and audit logs.' },
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('Dashboard');
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [trendPeriod, setTrendPeriod] = useState<TrendPeriod>('6 Months');
  const [darkMode, setDarkMode] = useState(false);
  const [themeMode, setThemeMode] = useState<UiThemeMode>('reditus-silk');

  const [transactions, setTransactions] = useState<TransactionItem[]>(INITIAL_TRANSACTIONS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [clients, setClients] = useState<ClientRecord[]>(INITIAL_CLIENTS);

  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [selectedTx, setSelectedTx] = useState<TransactionItem | null>(null);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const cardMult = 1;
  const combinedScale = 1;

  const totalBalance = Math.round(4860000 * cardMult);
  const revenue = Math.round(1845000 * combinedScale);
  const expenses = Math.round(982000 * combinedScale);
  const netProfit = Math.max(0, revenue - expenses);
  const receivables = Math.round(642000 * cardMult);
  const payables = Math.round(218500 * cardMult);
  const mrr = Math.round(1420000 * cardMult);
  const marginPct = revenue > 0 ? (netProfit / revenue) * 100 : 0;
  const distributableProfit = Math.round(netProfit * 0.54);

  const filteredTransactions = transactions;

  const globalSearchMatches = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return transactions.slice(0, 4);
    return transactions.filter(
      (tx) =>
        tx.merchant.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        tx.note.toLowerCase().includes(q)
    );
  }, [transactions, globalQuery]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleMarkComplete = (id: string) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === id ? { ...tx, status: 'Success' } : tx))
    );
    setSelectedTx((prev) => (prev && prev.id === id ? { ...prev, status: 'Success' } : prev));
  };

  const handleConvertDealToClient = (deal: DealItem) => {
    const already = clients.some((c) => c.name.toLowerCase() === deal.company.toLowerCase());
    if (already) return;
    const today = new Date().toISOString().slice(0, 10);
    const newClient: ClientRecord = {
      id: `cl-${Date.now()}`,
      name: deal.company,
      industry: 'Growth Account',
      city: 'Bengaluru, KA',
      website: '',
      gstin: '',
      contactName: deal.contactName,
      contactRole: 'Primary Contact',
      contactEmail: deal.contactEmail,
      contactPhone: '',
      accountManager: deal.rep,
      status: 'Onboarding',
      activeServices: ['Converted from Sales Pipeline'],
      contractStart: today,
      contractEnd: '2027-12-31',
      renewalDate: '2027-12-15',
      billingCycle: 'Monthly',
      retainerValue: Math.round(deal.value / 3),
      outstandingBalance: 0,
      totalRevenueYtd: deal.value,
      deliveryCostYtd: Math.round(deal.value * 0.45),
      internalNotes: deal.notes || 'Converted from closed-won CRM deal.',
      invoices: [],
      documents: [],
      communications: deal.activities.map((a) => ({
        id: a.id,
        date: a.date,
        channel: a.type === 'Proposal' ? 'Email' : a.type,
        summary: a.summary,
        by: a.by,
      })),
    };
    setClients((prev) => [newClient, ...prev]);
  };

  const handleSelectTheme = (mode: UiThemeMode) => {
    if (mode === 'reditus-dark') {
      setDarkMode(true);
    } else {
      setDarkMode(false);
      setThemeMode(mode);
    }
  };

  const meta = PAGE_META[activeTab];

  return (
    <div className="relative min-h-screen w-full transition-colors duration-200 flex flex-col">
      <SilkBackground theme={darkMode ? 'reditus-dark' : themeMode} />
      <div className="relative z-10 w-full flex-1 px-4 sm:px-6 lg:px-6 xl:px-8 2xl:px-10 py-4 lg:py-5 flex items-start">
        {/* Grouped 5-section Navigation Sidebar / Drawer */}
        <GroupedNavBar
          activeTab={activeTab}
          onSelect={setActiveTab}
          desktopOpen={desktopSidebarOpen}
          onToggleDesktop={() => setDesktopSidebarOpen((o) => !o)}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        {/* Right Content Column */}
        <div className="flex-1 min-w-0 flex flex-col gap-4 lg:gap-5">
          {/* Compact Top Utility Header */}
          <header className="flex items-center justify-between gap-3 flex-wrap sm:flex-nowrap shrink-0 print:hidden">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden w-10 h-10 rounded-full glass-pill-nav flex items-center justify-center text-[#1e3237] dark:text-[#e1ecef] cursor-pointer shrink-0"
              >
                <Menu className="w-[18px] h-[18px]" />
              </button>
              {!desktopSidebarOpen && (
                <button
                  type="button"
                  aria-label="Open sidebar"
                  title="Open sidebar"
                  onClick={() => setDesktopSidebarOpen(true)}
                  className="hidden lg:flex w-10 h-10 rounded-full glass-pill-nav items-center justify-center text-[#1e3237] dark:text-[#e1ecef] hover:bg-white dark:hover:bg-white/15 transition-colors cursor-pointer shrink-0"
                >
                  <PanelLeftOpen className="w-[18px] h-[18px]" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('Dashboard')}
                className={`${
                  desktopSidebarOpen ? 'lg:hidden' : 'inline-flex'
                } inline-flex items-center gap-2 text-[#142226] dark:text-white whitespace-nowrap shrink-0 cursor-pointer pr-1`}
              >
                <BrandMark className="w-7 h-7 shrink-0" />
                <span className="text-[18px] font-bold tracking-[-0.03em] lg:hidden xl:inline">
                  Reditus Labs
                </span>
              </button>
              <div className="hidden lg:block min-w-0">
                <h1 className="text-[26px] xl:text-[30px] font-semibold tracking-[-0.025em] text-[#111e22] dark:text-white leading-tight truncate">
                  {meta.heading}
                </h1>
                {meta.subtitle && (
                  <p className="text-[13.5px] text-[#4e646a] dark:text-[#a6bcc1] mt-0.5 truncate">
                    {meta.subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Open search"
                className="w-10 h-10 rounded-full glass-pill-nav flex items-center justify-center text-[#1e3237] dark:text-[#e1ecef] hover:bg-white dark:hover:bg-white/15 transition-colors cursor-pointer"
              >
                <Search className="w-[17px] h-[17px]" />
              </button>

              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Notifications"
                  className="relative w-10 h-10 rounded-full glass-pill-nav flex items-center justify-center text-[#1e3237] dark:text-[#e1ecef] hover:bg-white dark:hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <Bell className="w-[17px] h-[17px]" />
                  {unreadCount > 0 && (
                    <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[#D97706] ring-2 ring-white dark:ring-[#18262b]" />
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2.5 w-80 rounded-[20px] bg-white/95 dark:bg-[#18262b]/95 backdrop-blur-xl border border-black/5 dark:border-white/10 shadow-2xl p-4 z-30">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[14px] font-semibold text-[#111e22] dark:text-white">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-[12px] font-medium text-[#1d6e75] dark:text-[#7ccfd5] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="flex flex-col gap-2.5">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3 rounded-xl text-left border ${
                            n.read
                              ? 'bg-black/[0.02] dark:bg-white/[0.03] border-transparent'
                              : 'bg-[#e8f4f5] dark:bg-[#1f3b40]/60 border-[#1d6e75]/15'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-semibold text-[#111e22] dark:text-white">
                              {n.title}
                            </span>
                            <span className="text-[11px] text-[#667b81] dark:text-[#9cb2b7] whitespace-nowrap">
                              {n.time}
                            </span>
                          </div>
                          <p className="text-[12px] text-[#4f656b] dark:text-[#b4c6ca] mt-1 leading-relaxed">
                            {n.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="w-10 h-10 rounded-full glass-pill-nav flex items-center justify-center text-[#1e3237] dark:text-[#e1ecef] hover:bg-white dark:hover:bg-white/15 transition-colors cursor-pointer"
              >
                {darkMode ? <Sun className="w-[17px] h-[17px]" /> : <Moon className="w-[17px] h-[17px]" />}
              </button>

              <div className="relative" ref={profileRef}>
                <UserAvatar onClick={() => setProfileOpen((o) => !o)} />
                {profileOpen && (
                  <div className="absolute right-0 mt-2.5 w-60 rounded-[20px] bg-white/95 dark:bg-[#18262b]/95 backdrop-blur-xl border border-black/5 dark:border-white/10 shadow-2xl p-4 z-30">
                    <div className="font-semibold text-[14px] text-[#111e22] dark:text-white">
                      Rahul Balaskandan
                    </div>
                    <div className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mb-3">
                      Reditus Labs · Managing Partner
                    </div>
                    <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-2.5 flex flex-col gap-1">
                      <button type="button" onClick={() => { setActiveTab('Partners'); setProfileOpen(false); }} className="text-left px-2.5 py-1.5 rounded-lg text-[13px] text-[#283f45] dark:text-[#d8e6e9] hover:bg-black/[0.04] dark:hover:bg-white/5 cursor-pointer">
                        Partner Management
                      </button>
                      <button type="button" onClick={() => { setActiveTab('Reports'); setProfileOpen(false); }} className="text-left px-2.5 py-1.5 rounded-lg text-[13px] text-[#283f45] dark:text-[#d8e6e9] hover:bg-black/[0.04] dark:hover:bg-white/5 cursor-pointer">
                        Reports & Exports
                      </button>
                      <button type="button" onClick={() => { setActiveTab('Settings'); setProfileOpen(false); }} className="text-left px-2.5 py-1.5 rounded-lg text-[13px] text-[#283f45] dark:text-[#d8e6e9] hover:bg-black/[0.04] dark:hover:bg-white/5 cursor-pointer">
                        Workspace Settings
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Mobile Page Title */}
          <div className="lg:hidden">
            <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[#111e22] dark:text-white leading-tight">
              {meta.heading}
            </h1>
            {meta.subtitle && (
              <p className="text-[13px] text-[#4e646a] dark:text-[#a6bcc1] mt-0.5">
                {meta.subtitle}
              </p>
            )}
          </div>

          {/* Active View Content */}
          <main className="flex-1 flex flex-col gap-4 lg:gap-5 min-h-0">
            {activeTab === 'Dashboard' && (
              <div className="flex-1 flex flex-col gap-4 lg:gap-5 min-h-0">
                <div className="shrink-0">
                  <KpiStrip
                    totalBalance={totalBalance}
                    revenue={revenue}
                    expenses={expenses}
                    netProfit={netProfit}
                    onCardClick={(metric) => {
                      if (metric === 'balance') setActiveTab('Accounting');
                      else if (metric === 'profit') setActiveTab('Partners');
                      else setActiveTab('Analytics');
                    }}
                  />
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 lg:gap-5 items-stretch min-h-[300px]">
                  <div className="xl:col-span-8 min-h-0 flex flex-col">
                    <BalanceTrendCard
                      scale={combinedScale}
                      receivables={receivables}
                      payables={payables}
                      mrr={mrr}
                      marginPct={marginPct}
                      period={trendPeriod}
                      onPeriodChange={setTrendPeriod}
                    />
                  </div>
                  <div className="xl:col-span-4 min-h-0 flex flex-col">
                    <ProfitAllocationCard
                      netProfit={netProfit}
                      onExpand={() => setActiveTab('Partners')}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-[1.24fr_0.94fr_0.94fr] gap-4 lg:gap-5 items-stretch min-h-[290px]">
                  <div className="min-h-0 flex flex-col">
                    <TransactionHistoryCard
                      transactions={filteredTransactions}
                      onSelectTransaction={setSelectedTx}
                      onViewAll={() => setActiveTab('Payments')}
                    />
                  </div>
                  <div className="min-h-0 flex flex-col">
                    <SpendingBreakdownCard scale={combinedScale} />
                  </div>
                  <div className="min-h-0 flex flex-col">
                    <InsightsCard onNavigate={setActiveTab} />
                  </div>
                </div>

                <BusinessOperationsRow distributableProfit={distributableProfit} />
              </div>
            )}

            {activeTab === 'Analytics' && <AnalyticsView />}
            {activeTab === 'Accounting' && <AccountingView />}
            {activeTab === 'Invoices' && <InvoicesView />}
            {activeTab === 'Payments' && <PaymentsView />}
            {activeTab === 'Expenses' && <ExpensesView />}
            {activeTab === 'Sales' && <SalesView onConvertToClient={handleConvertDealToClient} />}
            {activeTab === 'Clients' && <ClientsView clients={clients} onUpdateClients={setClients} />}
            {activeTab === 'Proposals' && <ProposalsView />}
            {activeTab === 'Projects' && <ProjectsView />}
            {activeTab === 'Infra' && <InfrastructureView />}
            {activeTab === 'Documents' && <DocumentsView />}
            {activeTab === 'Partners' && <PartnersView />}
            {activeTab === 'Reports' && <ReportsView />}
            {activeTab === 'Settings' && (
              <SettingsView
                themeMode={themeMode}
                darkMode={darkMode}
                onSelectTheme={handleSelectTheme}
              />
            )}
          </main>
        </div>
      </div>

      {/* Global Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/25 dark:bg-black/55 backdrop-blur-sm flex items-start justify-center pt-24 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-[24px] bg-white/95 dark:bg-[#17252a]/95 backdrop-blur-xl border border-white dark:border-white/10 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.08]">
              <Search className="w-4 h-4 text-[#5b7177] dark:text-[#a8bcc0]" />
              <input
                type="text"
                autoFocus
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search transactions, merchants, or categories..."
                className="flex-1 bg-transparent text-[14.5px] text-[#111e22] dark:text-white placeholder:text-[#7a8f95] focus:outline-none"
              />
              <button
                type="button"
                aria-label="Close search"
                onClick={() => setSearchOpen(false)}
                className="w-7 h-7 rounded-full flex items-center justify-center text-[#5b7177] hover:bg-black/[0.05] dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 max-h-72 overflow-y-auto reditus-scroll">
              {globalSearchMatches.length === 0 ? (
                <p className="text-center py-6 text-[13px] text-[#5e7379] dark:text-[#9cb2b7]">
                  No results for "{globalQuery}"
                </p>
              ) : (
                <div className="flex flex-col gap-1">
                  {globalSearchMatches.map((tx) => (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => {
                        setSelectedTx(tx);
                        setSearchOpen(false);
                      }}
                      className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <MerchantBadge tx={tx} size="sm" />
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[#111e22] dark:text-white truncate">
                            {tx.merchant}
                          </div>
                          <div className="text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                            {tx.category} · {tx.dateGroup}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[13.5px] font-semibold tabular-nums whitespace-nowrap ${
                          tx.amount > 0
                            ? 'text-[#0F766E] dark:text-[#45D1C2]'
                            : 'text-[#152429] dark:text-white'
                        }`}
                      >
                        {tx.amount > 0
                          ? formatCurrency(tx.amount, 2)
                          : `- ${formatCurrency(Math.abs(tx.amount), 2)}`}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Transaction Receipt Modal */}
      {selectedTx && (
        <div
          className="fixed inset-0 z-40 bg-black/25 dark:bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedTx(null)}
        >
          <div
            className="w-full max-w-md rounded-[24px] bg-white/95 dark:bg-[#17252a]/95 backdrop-blur-xl border border-white dark:border-white/10 shadow-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-5">
              <div className="flex items-center gap-3.5">
                <MerchantBadge tx={selectedTx} />
                <div>
                  <h3 className="text-[18px] font-semibold text-[#111e22] dark:text-white">
                    {selectedTx.merchant}
                  </h3>
                  <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                    {selectedTx.dateGroup} · {selectedTx.time}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close transaction detail"
                onClick={() => setSelectedTx(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#5b7177] hover:bg-black/[0.05] dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-[32px] font-semibold tracking-[-0.03em] tabular-nums mb-5 text-[#111e22] dark:text-white">
              {selectedTx.amount > 0
                ? formatCurrency(selectedTx.amount, 2)
                : `- ${formatCurrency(Math.abs(selectedTx.amount), 2)}`}
            </div>

            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08] text-[13.5px] mb-5">
              <div className="flex justify-between py-2.5">
                <span className="text-[#5e7379] dark:text-[#9cb2b7]">Status</span>
                <span
                  className={`inline-flex items-center gap-1.5 font-semibold ${
                    selectedTx.status === 'Success'
                      ? 'text-[#0F766E] dark:text-[#45D1C2]'
                      : 'text-[#B45309] dark:text-[#F6B95E]'
                  }`}
                >
                  {selectedTx.status === 'Success' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Clock className="w-3.5 h-3.5" />
                  )}
                  {selectedTx.status}
                </span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-[#5e7379] dark:text-[#9cb2b7]">Category</span>
                <span className="font-medium text-[#111e22] dark:text-white">{selectedTx.category}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-[#5e7379] dark:text-[#9cb2b7]">Account</span>
                <span className="font-medium text-[#111e22] dark:text-white">
                  {ACCOUNT_LABELS[selectedTx.cardId]}
                </span>
              </div>
              <div className="py-2.5">
                <span className="block text-[#5e7379] dark:text-[#9cb2b7] mb-1">Note</span>
                <p className="text-[#23383e] dark:text-[#d8e6e9] leading-relaxed">{selectedTx.note}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {selectedTx.status !== 'Success' && (
                <button
                  type="button"
                  onClick={() => handleMarkComplete(selectedTx.id)}
                  className="flex-1 h-10 rounded-xl bg-[#276b71] hover:bg-[#1f595e] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  Mark Completed
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="flex-1 h-10 rounded-xl bg-black/[0.05] dark:bg-white/10 hover:bg-black/[0.08] dark:hover:bg-white/15 text-[#111e22] dark:text-white text-[13px] font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
