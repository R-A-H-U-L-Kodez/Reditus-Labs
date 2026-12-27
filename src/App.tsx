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
import {
  BillingInvoice,
  INITIAL_BILLING_INVOICES,
  InvoiceStatus,
  computeInvoiceTotals,
} from './data/billingData';
import {
  INITIAL_PAYMENTS,
  PaymentRecord,
  ReconciliationStatus,
  generatePaymentReference,
} from './data/paymentsData';
import {
  ExpenseApprovalStatus,
  ExpenseRecord,
  INITIAL_EXPENSES,
} from './data/expensesData';
import {
  DistributionEntry,
  INITIAL_DISTRIBUTIONS,
  INITIAL_PARTNERS,
  PartnerProfile,
  WORKING_CAPITAL_RESERVE,
} from './data/partnersData';
import { INITIAL_PROJECTS, ProjectRecord } from './data/projectsData';
import { INITIAL_INFRA_ITEMS, InfraItem } from './data/infraData';
import { DealItem } from './data/crmData';
import { BrandWordmark, UserAvatar } from './components/BrandMark';
import { GroupedNavBar } from './components/GroupedNavBar';
import { KpiStrip } from './components/KpiStrip';
import { BalanceTrendCard } from './components/BalanceTrendCard';
import { ProfitAllocationCard } from './components/ProfitAllocationCard';
import { MerchantBadge } from './components/TransactionHistoryCard';
import { ActionCenterCard } from './components/ActionCenterCard';
import { SpendingBreakdownCard } from './components/SpendingBreakdownCard';
import { InsightsCard } from './components/InsightsCard';
import { BusinessOperationsRow } from './components/BusinessOperationsRow';
import { AnalyticsView } from './components/AnalyticsView';
import { ForecastView } from './components/ForecastView';
import { InvoicesView } from './components/InvoicesView';
import { SalesView } from './components/SalesView';
import { ClientsView } from './components/ClientsView';
import { ExpensesView } from './components/ExpensesView';
import { InfrastructureView } from './components/InfrastructureView';
import { PartnersView } from './components/PartnersView';
import { DocumentsView } from './components/DocumentsView';
import { ProjectsView } from './components/ProjectsView';
import { SettingsView } from './components/SettingsView';
import { compute30DayProjectedCash } from './components/CashFlowForecastPanel';
import type { FounderPackData } from './components/MonthlyFounderPackModal';
import { SilkBackground, UiThemeMode } from './components/SilkBackground';
import { LandingIntro } from './components/LandingIntro';
import { clearLocalSnapshot, loadLocalState, saveLocalSnapshot } from './lib/localStore';

const PAGE_META: Record<NavTab, { heading: string; subtitle: string | null }> = {
  Dashboard: { heading: 'Home', subtitle: 'Live snapshot of cash, active delivery, revenue, and pending actions.' },
  Analytics: { heading: 'Performance', subtitle: 'Historical revenue, margins, collections, and team delivery results.' },
  Forecast: { heading: 'Forecast', subtitle: 'Forward cash scenarios, liquidity calendar, certainty layers, and outlook.' },
  Invoices: { heading: 'Billing & Payments', subtitle: 'Invoices, payment logs, recurring retainers, reminders, and reconciliation.' },
  Expenses: { heading: 'Expenses', subtitle: 'Team costs, founder draws, reimbursements, and vendor spend.' },
  Sales: { heading: 'Pipeline', subtitle: 'Track incoming leads, active deals, proposals, and close probabilities.' },
  Clients: { heading: 'Clients', subtitle: 'Active retainers, SLAs, account statements, and client health.' },
  Infra: { heading: 'Infrastructure', subtitle: 'GPUs, hosting, AI APIs, dev tools, renewals, and client cost recovery.' },
  Documents: { heading: 'Documents', subtitle: 'Client folders for signed MSAs, SOWs, proposals, and uploaded PDFs.' },
  Projects: { heading: 'Projects', subtitle: 'Active client builds, deliverables, owners, and billable milestones.' },
  Partners: { heading: 'Founders & Equity', subtitle: '40% company retention, operating reserve buffer, 25% shares, and payouts.' },
  Settings: { heading: 'Settings', subtitle: 'Company profile, permissions, accounting defaults, theme, and data export.' },
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('Dashboard');
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [trendPeriod, setTrendPeriod] = useState<TrendPeriod>('6 Months');
  const [darkMode, setDarkMode] = useState<boolean>(() => loadLocalState('darkMode', false));
  const [themeMode, setThemeMode] = useState<UiThemeMode>(() =>
    loadLocalState<UiThemeMode>('themeMode', 'reditus-silk')
  );

  const [transactions, setTransactions] = useState<TransactionItem[]>(() =>
    loadLocalState('transactions', INITIAL_TRANSACTIONS)
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadLocalState('notifications', INITIAL_NOTIFICATIONS)
  );
  const [clients, setClients] = useState<ClientRecord[]>(() =>
    loadLocalState('clients', INITIAL_CLIENTS)
  );
  const [billingInvoices, setBillingInvoices] = useState<BillingInvoice[]>(() =>
    loadLocalState('billingInvoices', INITIAL_BILLING_INVOICES)
  );
  const [payments, setPayments] = useState<PaymentRecord[]>(() =>
    loadLocalState('payments', INITIAL_PAYMENTS)
  );
  const [expensesList, setExpensesList] = useState<ExpenseRecord[]>(() =>
    loadLocalState('expensesList', INITIAL_EXPENSES)
  );
  const [partners, setPartners] = useState<PartnerProfile[]>(() =>
    loadLocalState('partners', INITIAL_PARTNERS)
  );
  const [distributions, setDistributions] = useState<DistributionEntry[]>(() =>
    loadLocalState('distributions', INITIAL_DISTRIBUTIONS)
  );
  const [projects, setProjects] = useState<ProjectRecord[]>(() =>
    loadLocalState('projects', INITIAL_PROJECTS)
  );
  const [infraItems, setInfraItems] = useState<InfraItem[]>(() =>
    loadLocalState('infraItems', INITIAL_INFRA_ITEMS)
  );
  const [companyRetainedPct, setCompanyRetainedPct] = useState<number>(() =>
    loadLocalState('companyRetainedPct', 40)
  );
  const [reserveMonths, setReserveMonths] = useState<number>(() =>
    loadLocalState('reserveMonths', 3)
  );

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
    const id = window.setTimeout(() => {
      saveLocalSnapshot({
        darkMode,
        themeMode,
        transactions,
        notifications,
        clients,
        billingInvoices,
        payments,
        expensesList,
        partners,
        distributions,
        projects,
        infraItems,
        companyRetainedPct,
        reserveMonths,
      });
    }, 300);
    return () => window.clearTimeout(id);
  }, [
    billingInvoices,
    clients,
    companyRetainedPct,
    darkMode,
    distributions,
    expensesList,
    infraItems,
    notifications,
    partners,
    payments,
    projects,
    reserveMonths,
    themeMode,
    transactions,
  ]);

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

  const clientNames = useMemo(() => clients.map((c) => c.name), [clients]);

  const invoiceTotalsSummary = useMemo(() => {
    let invoiced = 0;
    let unpaid = 0;
    for (const inv of billingInvoices) {
      const total = computeInvoiceTotals(inv).total;
      if (inv.status !== 'Draft') {
        invoiced += total;
        unpaid += Math.max(0, total - inv.paidAmount);
      }
    }
    return { invoiced, unpaid };
  }, [billingInvoices]);

  const liveExpenseTotal = useMemo(
    () =>
      expensesList
        .filter((e) => e.status !== 'Rejected')
        .reduce((s, e) => s + e.amount, 0),
    [expensesList]
  );

  const cashCollected = useMemo(
    () =>
      billingInvoices.reduce((s, inv) => s + Math.min(inv.paidAmount, computeInvoiceTotals(inv).total), 0),
    [billingInvoices]
  );

  const monthlyBurn = useMemo(() => {
    const recurringExp = expensesList
      .filter((e) => e.recurring && e.status !== 'Rejected')
      .reduce((s, e) => s + e.amount, 0);
    const activeInfra = infraItems.filter((it) => it.status !== 'Cancelled').reduce(
      (s, it) => s + it.monthlyCost,
      0
    );
    return Math.max(recurringExp + activeInfra, 180000);
  }, [expensesList, infraItems]);

  const partnerSettlementOutflows = useMemo(
    () =>
      payments
        .filter((p) => p.direction === 'Outgoing' && p.notes.toLowerCase().includes('partner settlement'))
        .reduce((s, p) => s + p.amount, 0),
    [payments]
  );

  const revenue = Math.max(invoiceTotalsSummary.invoiced, 0);
  const expenses = liveExpenseTotal;
  const netProfit = Math.max(0, revenue - expenses);
  const totalBalance = Math.max(
    0,
    4860000 + revenue - 1845000 - (expenses - 982000) - partnerSettlementOutflows
  );
  const receivables = invoiceTotalsSummary.unpaid;
  const payables = Math.round(218500 * cardMult);
  const mrr = Math.round(1420000 * cardMult);
  const marginPct = revenue > 0 ? (netProfit / revenue) * 100 : 0;

  const companyRetainedAmount = Math.round((netProfit * companyRetainedPct) / 100);
  const targetReserve = Math.round(monthlyBurn * reserveMonths);
  const reserveShortfall =
    reserveMonths > 0 ? Math.max(0, targetReserve - WORKING_CAPITAL_RESERVE) : 0;
  const distributableProfit = Math.max(
    0,
    netProfit - companyRetainedAmount - reserveShortfall
  );
  const forecast30dNet = useMemo(
    () => compute30DayProjectedCash(totalBalance, billingInvoices, expensesList),
    [billingInvoices, expensesList, totalBalance]
  );

  const founderPackData: FounderPackData = useMemo(
    () => ({
      periodLabel: 'December 2026',
      revenueBilled: revenue,
      cashCollected,
      totalExpenses: expenses,
      netProfit,
      marginPct,
      companyRetainedPct,
      companyRetainedAmount,
      reserveMonths,
      monthlyBurn,
      currentReserve: WORKING_CAPITAL_RESERVE,
      targetReserve,
      reserveShortfall,
      distributablePool: distributableProfit,
      openReceivables: receivables,
      forecast30dNet,
      partners,
    }),
    [
      cashCollected,
      companyRetainedAmount,
      companyRetainedPct,
      distributableProfit,
      expenses,
      forecast30dNet,
      marginPct,
      monthlyBurn,
      netProfit,
      partners,
      receivables,
      reserveMonths,
      reserveShortfall,
      revenue,
      targetReserve,
    ]
  );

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

  const globalEntityMatches = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { id: string; label: string; meta: string; tab: NavTab }[] = [];
    for (const c of clients) {
      if (c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q) || c.contactName.toLowerCase().includes(q)) {
        results.push({ id: `cl-${c.id}`, label: c.name, meta: `Client · ${c.status}`, tab: 'Clients' });
      }
    }
    for (const inv of billingInvoices) {
      if (inv.number.toLowerCase().includes(q) || inv.client.toLowerCase().includes(q)) {
        results.push({ id: `inv-${inv.id}`, label: `${inv.number} · ${inv.client}`, meta: `Invoice · ${inv.status}`, tab: 'Invoices' });
      }
    }
    for (const p of projects) {
      if (p.name.toLowerCase().includes(q) || p.client.toLowerCase().includes(q)) {
        results.push({ id: `prj-${p.id}`, label: p.name, meta: `Project · ${p.client}`, tab: 'Projects' });
      }
    }
    return results.slice(0, 6);
  }, [globalQuery, clients, billingInvoices, projects]);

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

  const syncInvoiceToClients = (updatedInv: BillingInvoice, allInvoices: BillingInvoice[]) => {
    const total = computeInvoiceTotals(updatedInv).total;
    const mappedStatus: ClientRecord['invoices'][number]['status'] =
      updatedInv.status === 'Paid'
        ? 'Paid'
        : updatedInv.status === 'Overdue'
          ? 'Overdue'
          : updatedInv.status === 'Partially paid'
            ? 'Partially paid'
            : 'Sent';
    setClients((prev) =>
      prev.map((c) => {
        if (c.name.toLowerCase() !== updatedInv.client.toLowerCase()) return c;
        const exists = c.invoices.some((i) => i.number === updatedInv.number);
        const nextInvoices = exists
          ? c.invoices.map((i) =>
              i.number === updatedInv.number
                ? { ...i, amount: total, date: updatedInv.issueDate, status: mappedStatus }
                : i
            )
          : [{ number: updatedInv.number, date: updatedInv.issueDate, amount: total, status: mappedStatus }, ...c.invoices];
        const liveOutstanding = allInvoices
          .filter((inv) => inv.client.toLowerCase() === c.name.toLowerCase() && inv.status !== 'Draft')
          .reduce((sum, inv) => sum + Math.max(0, computeInvoiceTotals(inv).total - inv.paidAmount), 0);
        return { ...c, invoices: nextInvoices, outstandingBalance: liveOutstanding };
      })
    );
  };

  const handleSaveInvoice = (saved: BillingInvoice) => {
    setBillingInvoices((prev) => {
      const exists = prev.some((i) => i.id === saved.id);
      const next = exists ? prev.map((i) => (i.id === saved.id ? saved : i)) : [saved, ...prev];
      syncInvoiceToClients(saved, next);
      return next;
    });
  };

  const handleUpdateInvoiceStatus = (invoiceId: string, nextStatus: InvoiceStatus) => {
    setBillingInvoices((prev) => {
      let updatedRow: BillingInvoice | null = null;
      const next = prev.map((row) => {
        if (row.id !== invoiceId) return row;
        const total = computeInvoiceTotals(row).total;
        let nextPaid = row.paidAmount;
        if (nextStatus === 'Paid') nextPaid = total;
        else if (nextStatus === 'Draft' || nextStatus === 'Sent') nextPaid = 0;
        else if (nextStatus === 'Partially paid' && (nextPaid === 0 || nextPaid >= total)) {
          nextPaid = Math.round(total * 0.5);
        }
        updatedRow = { ...row, status: nextStatus, paidAmount: nextPaid };
        return updatedRow;
      });
      if (updatedRow) syncInvoiceToClients(updatedRow, next);
      return next;
    });
  };

  const handleRecordPayment = (record: PaymentRecord) => {
    setPayments((prev) => [record, ...prev]);
    if (record.direction === 'Incoming' && record.invoiceRef) {
      setBillingInvoices((prev) => {
        let updatedRow: BillingInvoice | null = null;
        const next = prev.map((inv) => {
          if (inv.number !== record.invoiceRef) return inv;
          const total = computeInvoiceTotals(inv).total;
          const nextPaid = Math.min(total, inv.paidAmount + record.amount);
          const nextStatus: InvoiceStatus = nextPaid >= total ? 'Paid' : 'Partially paid';
          updatedRow = { ...inv, paidAmount: nextPaid, status: nextStatus };
          return updatedRow;
        });
        if (updatedRow) syncInvoiceToClients(updatedRow, next);
        return next;
      });
    }
  };

  const handleRecordInvoicePayment = (inv: BillingInvoice, amount: number) => {
    const total = computeInvoiceTotals(inv).total;
    const isPartial = inv.paidAmount + amount < total;
    handleRecordPayment({
      id: `pay-inv-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      direction: 'Incoming',
      counterparty: inv.client,
      method: 'Bank Transfer',
      reference: generatePaymentReference('Bank Transfer'),
      invoiceRef: inv.number,
      invoiceTotal: total,
      amount,
      isPartial,
      reconciliation: 'Pending',
      notes: isPartial ? `Partial payment for ${inv.number}.` : `Payment logged for ${inv.number}.`,
    });
  };

  const handleUpdateReconciliation = (id: string, next: ReconciliationStatus) => {
    setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, reconciliation: next } : p)));
  };

  const handleAddExpense = (rec: ExpenseRecord) => {
    setExpensesList((prev) => [rec, ...prev]);
    if (rec.entryType === 'draw' && rec.employee) {
      const target = partners.find((p) => p.name.toLowerCase() === rec.employee!.toLowerCase());
      if (target) {
        setPartners((prev) =>
          prev.map((p) =>
            p.id === target.id ? { ...p, withdrawnYtd: p.withdrawnYtd + rec.amount } : p
          )
        );
        setDistributions((prev) => [
          {
            id: `dist-draw-${Date.now()}`,
            date: rec.date,
            period: rec.date.slice(0, 7),
            partnerId: target.id,
            partnerName: target.name,
            type: 'Withdrawal',
            amount: rec.amount,
            status: 'Settled',
            note: rec.note || 'Founder draw logged from Expenses',
          },
          ...prev,
        ]);
      }
    }
  };

  const handleUpdateExpenseStatus = (id: string, status: ExpenseApprovalStatus) => {
    setExpensesList((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
  };

  const handleSettlePartner = (partner: PartnerProfile) => {
    if (partner.pendingSettlement <= 0) return;
    const amt = partner.pendingSettlement;
    setPartners((prev) =>
      prev.map((p) =>
        p.id === partner.id
          ? { ...p, withdrawnYtd: p.withdrawnYtd + amt, pendingSettlement: 0 }
          : p
      )
    );
    setDistributions((prev) =>
      prev.map((d) =>
        d.partnerId === partner.id && d.status === 'Pending' ? { ...d, status: 'Settled' } : d
      )
    );
    // Log a real outgoing payment so Payments & live bank balance stay synced
    setPayments((prev) => [
      {
        id: `pay-part-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        direction: 'Outgoing',
        counterparty: partner.name,
        method: 'Bank Transfer',
        reference: generatePaymentReference('Bank Transfer'),
        amount: amt,
        isPartial: false,
        reconciliation: 'Reconciled',
        notes: `Partner settlement payout (${partner.ownershipPct}% equity) — ${partner.role}.`,
      },
      ...prev,
    ]);
  };

  const handleExportWorkspaceJson = () => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      company: 'Reditus Labs',
      clients,
      invoices: billingInvoices,
      payments,
      expenses: expensesList,
      partners,
      distributions,
      projects,
      infraItems,
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reditus-labs-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleUpdateEquity = (updates: { id: string; ownershipPct: number }[]) => {
    setPartners((prev) =>
      prev.map((p) => {
        const hit = updates.find((u) => u.id === p.id);
        return hit ? { ...p, ownershipPct: hit.ownershipPct } : p;
      })
    );
  };

  const handleResetLocalData = () => {
    clearLocalSnapshot();
    setTransactions(INITIAL_TRANSACTIONS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setClients(INITIAL_CLIENTS);
    setBillingInvoices(INITIAL_BILLING_INVOICES);
    setPayments(INITIAL_PAYMENTS);
    setExpensesList(INITIAL_EXPENSES);
    setPartners(INITIAL_PARTNERS);
    setDistributions(INITIAL_DISTRIBUTIONS);
    setProjects(INITIAL_PROJECTS);
    setInfraItems(INITIAL_INFRA_ITEMS);
    setCompanyRetainedPct(40);
    setReserveMonths(3);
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
      <LandingIntro />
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
          <header className="rl-header-enter flex items-center justify-between gap-3 flex-wrap sm:flex-nowrap shrink-0 print:hidden">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden w-10 h-10 rounded-full glass-pill flex items-center justify-center text-[#1e3237] dark:text-[#e1ecef] cursor-pointer shrink-0"
              >
                <Menu className="w-[18px] h-[18px]" />
              </button>
              {!desktopSidebarOpen && (
                <button
                  type="button"
                  aria-label="Open sidebar"
                  title="Open sidebar"
                  onClick={() => setDesktopSidebarOpen(true)}
                  className="hidden lg:flex w-10 h-10 rounded-full glass-pill items-center justify-center text-[#1e3237] dark:text-[#e1ecef] hover:bg-white dark:hover:bg-white/15 transition-colors cursor-pointer shrink-0"
                >
                  <PanelLeftOpen className="w-[18px] h-[18px]" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('Dashboard')}
                aria-label="ReditusLabs Dashboard"
                className={`${
                  desktopSidebarOpen ? 'lg:hidden' : 'inline-flex'
                } inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer pr-2 py-0.5 rounded-lg transition-opacity duration-150 hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/40`}
              >
                <BrandWordmark className="h-[34px] sm:h-[38px] lg:h-[40px] w-auto max-w-[175px]" />
              </button>
              <div className="hidden lg:block min-w-0">
                <h1 className="text-[20px] xl:text-[22px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white leading-snug truncate">
                  {meta.heading}
                </h1>
                {meta.subtitle && (
                  <p className="text-[12px] text-[#4e646a] dark:text-[#a6bcc1] leading-snug truncate">
                    {meta.subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Desktop rotating conic beam search trigger */}
              <div className="hidden md:block chatbox-beam-shell relative rounded-full">
                <div
                  aria-hidden="true"
                  className="chatbox-beam-glow pointer-events-none absolute -inset-0.5 rounded-full"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Search workspace"
                  className="relative h-10 pl-3.5 pr-4 rounded-full bg-white/82 dark:bg-[#142028]/88 backdrop-blur-md flex items-center gap-2.5 text-[12.5px] text-[#647178] dark:text-[#93A6B0] hover:text-[#171B1E] dark:hover:text-[#EEF3F5] transition-colors cursor-pointer min-w-[190px] xl:min-w-[230px]"
                >
                  <div
                    aria-hidden="true"
                    className="chatbox-beam-border pointer-events-none absolute inset-0 rounded-full"
                  />
                  <Search className="relative z-10 w-[15px] h-[15px] text-[#0F766E] dark:text-[#45D1C2] shrink-0" />
                  <span className="relative z-10 truncate">Search workspace…</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Open search"
                className="md:hidden w-10 h-10 rounded-full glass-pill flex items-center justify-center text-[#171B1E] dark:text-[#EEF3F5] hover:bg-white dark:hover:bg-white/15 transition-colors cursor-pointer"
              >
                <Search className="w-[17px] h-[17px]" />
              </button>

              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Notifications"
                  className="relative w-10 h-10 rounded-full glass-pill flex items-center justify-center text-[#171B1E] dark:text-[#EEF3F5] hover:bg-white dark:hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <Bell className="w-[17px] h-[17px]" />
                  {unreadCount > 0 && (
                    <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[#E8663A] ring-2 ring-white dark:ring-[#18262b]" />
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2.5 w-80 rounded-[20px] glass-panel shadow-2xl p-4 z-30">
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-display text-[14px] font-semibold text-[#171B1E] dark:text-[#EEF3F5]">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-[12px] font-medium text-[#0F766E] dark:text-[#45D1C2] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="flex flex-col gap-2.5">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3 rounded-[12px] text-left border ${
                            n.read
                              ? 'glass-inner'
                              : 'bg-[#E6F4F2] dark:bg-[rgba(15,118,110,0.24)] border-[#0F766E]/15'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-semibold text-[#171B1E] dark:text-[#EEF3F5]">
                              {n.title}
                            </span>
                            <span className="text-[11px] font-mono-num text-[#647178] dark:text-[#93A6B0] whitespace-nowrap">
                              {n.time}
                            </span>
                          </div>
                          <p className="text-[12px] text-[#52525B] dark:text-[#B4C3CB] mt-1 leading-relaxed">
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
                className="w-10 h-10 rounded-full glass-pill flex items-center justify-center text-[#171B1E] dark:text-[#EEF3F5] hover:bg-white dark:hover:bg-white/15 transition-colors cursor-pointer"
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
                      Reditus Labs · CEO
                    </div>
                    <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-2.5 flex flex-col gap-1">
                      <button type="button" onClick={() => { setActiveTab('Partners'); setProfileOpen(false); }} className="text-left px-2.5 py-1.5 rounded-lg text-[13px] text-[#283f45] dark:text-[#d8e6e9] hover:bg-black/[0.04] dark:hover:bg-white/5 cursor-pointer">
                        Founders & Equity
                      </button>
                      <button type="button" onClick={() => { setActiveTab('Settings'); setProfileOpen(false); }} className="text-left px-2.5 py-1.5 rounded-lg text-[13px] text-[#283f45] dark:text-[#d8e6e9] hover:bg-black/[0.04] dark:hover:bg-white/5 cursor-pointer">
                        Settings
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
          <main key={activeTab} className="rl-page-enter flex-1 flex flex-col gap-4 lg:gap-5 min-h-0">
            {activeTab === 'Dashboard' && (
              <div className="flex-1 flex flex-col gap-4 lg:gap-5 min-h-0">
                <div className="shrink-0 rl-stagger rl-delay-1">
                  <KpiStrip
                    totalBalance={totalBalance}
                    revenue={revenue}
                    expenses={expenses}
                    netProfit={netProfit}
                    onCardClick={(metric) => {
                      if (metric === 'balance') setActiveTab('Invoices');
                      else if (metric === 'profit') setActiveTab('Partners');
                      else setActiveTab('Analytics');
                    }}
                  />
                </div>

                <div className="rl-stagger rl-delay-2 grid grid-cols-1 xl:grid-cols-12 gap-4 lg:gap-5 items-stretch min-h-[300px]">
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
                      companyRetainedPct={companyRetainedPct}
                      onExpand={() => setActiveTab('Partners')}
                    />
                  </div>
                </div>

                <div className="rl-stagger rl-delay-3 grid grid-cols-1 xl:grid-cols-[1.24fr_0.94fr_0.94fr] gap-4 lg:gap-5 items-stretch min-h-[290px]">
                  <div className="min-h-0 flex flex-col">
                    <ActionCenterCard
                      invoices={billingInvoices}
                      payments={payments}
                      expenses={expensesList}
                      partners={partners}
                      onMarkInvoicePaid={handleRecordInvoicePayment}
                      onUpdateExpenseStatus={handleUpdateExpenseStatus}
                      onNavigate={setActiveTab}
                    />
                  </div>
                  <div className="min-h-0 flex flex-col">
                    <SpendingBreakdownCard scale={combinedScale} />
                  </div>
                  <div className="min-h-0 flex flex-col">
                    <InsightsCard onNavigate={setActiveTab} />
                  </div>
                </div>

                <div className="rl-stagger rl-delay-4">
                  <BusinessOperationsRow
                    distributableProfit={distributableProfit}
                    poolPct={Math.max(0, 100 - companyRetainedPct)}
                  />
                </div>
              </div>
            )}

            {activeTab === 'Analytics' && (
              <AnalyticsView
                clients={clients}
                billingInvoices={billingInvoices}
                expenses={expensesList}
                projects={projects}
                payments={payments}
                infraItems={infraItems}
                founderPackData={founderPackData}
              />
            )}
            {activeTab === 'Forecast' && (
              <ForecastView
                startingBalance={totalBalance}
                billingInvoices={billingInvoices}
                expenses={expensesList}
                clients={clients}
                projects={projects}
                companyRetainedPct={companyRetainedPct}
                reserveMonths={reserveMonths}
                founderPackData={founderPackData}
              />
            )}
            {activeTab === 'Invoices' && (
              <InvoicesView
                invoices={billingInvoices}
                clientNames={clientNames}
                onSaveInvoice={handleSaveInvoice}
                onStatusChange={handleUpdateInvoiceStatus}
                onRecordInvoicePayment={handleRecordInvoicePayment}
                payments={payments}
                onRecordPayment={handleRecordPayment}
                onUpdateReconciliation={handleUpdateReconciliation}
              />
            )}
            {activeTab === 'Expenses' && (
              <ExpensesView
                expenses={expensesList}
                clientNames={clientNames}
                onAddExpense={handleAddExpense}
                onUpdateExpenseStatus={handleUpdateExpenseStatus}
              />
            )}
            {activeTab === 'Sales' && <SalesView onConvertToClient={handleConvertDealToClient} />}
            {activeTab === 'Clients' && (
              <ClientsView
                clients={clients}
                billingInvoices={billingInvoices}
                projects={projects}
                onUpdateClients={setClients}
              />
            )}
            {activeTab === 'Projects' && (
              <ProjectsView
                projects={projects}
                clientNames={clientNames}
                billingInvoices={billingInvoices}
                onUpdateProjects={setProjects}
                onSaveInvoice={handleSaveInvoice}
              />
            )}
            {activeTab === 'Infra' && (
              <InfrastructureView items={infraItems} onUpdateItems={setInfraItems} />
            )}
            {activeTab === 'Documents' && <DocumentsView clientNames={clientNames} />}
            {activeTab === 'Partners' && (
              <PartnersView
                partners={partners}
                distributions={distributions}
                netProfit={netProfit}
                revenueBilled={revenue}
                cashCollected={cashCollected}
                totalExpenses={expenses}
                monthlyBurn={monthlyBurn}
                openReceivables={receivables}
                forecast30dNet={forecast30dNet}
                companyRetainedPct={companyRetainedPct}
                reserveMonths={reserveMonths}
                onChangeCompanyRetainedPct={setCompanyRetainedPct}
                onChangeReserveMonths={setReserveMonths}
                onSettlePartner={handleSettlePartner}
              />
            )}
            {activeTab === 'Settings' && (
              <SettingsView
                themeMode={themeMode}
                darkMode={darkMode}
                partners={partners}
                onUpdateEquity={handleUpdateEquity}
                onSelectTheme={handleSelectTheme}
                onExportData={handleExportWorkspaceJson}
                onResetLocalData={handleResetLocalData}
              />
            )}
          </main>
        </div>
      </div>

      {/* Global Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#18181B]/20 dark:bg-black/55 backdrop-blur-[4px] flex items-start justify-center pt-24 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg glass-panel rounded-[22px] shadow-2xl overflow-hidden p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="chatbox-beam-shell relative rounded-[16px] mb-2">
              <div
                aria-hidden="true"
                className="chatbox-beam-glow pointer-events-none absolute -inset-1 rounded-[18px]"
              />
              <div className="relative flex items-center gap-3 px-4 py-3 rounded-[16px] bg-white/92 dark:bg-[#142028]/95">
                <div
                  aria-hidden="true"
                  className="chatbox-beam-border pointer-events-none absolute inset-0 rounded-[16px]"
                />
                <Search className="relative z-10 w-4 h-4 text-[#0F766E] dark:text-[#45D1C2]" />
                <input
                  type="text"
                  autoFocus
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  placeholder="Search transactions, clients, invoices, or projects..."
                  className="relative z-10 flex-1 bg-transparent text-[13.5px] text-[#171B1E] dark:text-[#EEF3F5] placeholder:text-[#8E98A0] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={() => setSearchOpen(false)}
                  className="relative z-10 w-7 h-7 rounded-full glass-pill flex items-center justify-center text-[#52525B] hover:bg-white hover:text-[#171B1E] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="p-3 max-h-80 overflow-y-auto reditus-scroll flex flex-col gap-2">
              {globalEntityMatches.length > 0 && (
                <div className="flex flex-col gap-1 pb-2 border-b border-black/[0.06] dark:border-white/[0.08]">
                  <span className="px-3 text-[11px] font-semibold uppercase tracking-wide text-[#63787e] dark:text-[#9ab0b5]">
                    Workspace records
                  </span>
                  {globalEntityMatches.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.tab);
                        setSearchOpen(false);
                      }}
                      className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-left cursor-pointer"
                    >
                      <span className="text-[13.5px] font-semibold text-[#111e22] dark:text-white truncate">
                        {item.label}
                      </span>
                      <span className="text-[11.5px] font-medium text-[#0F766E] dark:text-[#45D1C2] whitespace-nowrap">
                        {item.meta}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {globalSearchMatches.length === 0 && globalEntityMatches.length === 0 ? (
                <p className="text-center py-6 text-[13px] text-[#5e7379] dark:text-[#9cb2b7]">
                  No results for "{globalQuery}"
                </p>
              ) : globalSearchMatches.length > 0 ? (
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
              ) : null}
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
                  className="flex-1 h-9 rounded-full bg-[#E8663A] hover:bg-[#D5582E] text-white text-[12.5px] font-medium shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] transition-colors cursor-pointer"
                >
                  Mark Completed
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="flex-1 h-9 rounded-full glass-pill text-[#3F3F46] dark:text-[#EEF3F5] hover:bg-white hover:text-[#171B1E] text-[12.5px] font-medium transition-colors cursor-pointer"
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
