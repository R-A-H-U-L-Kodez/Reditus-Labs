import React, { useMemo, useState } from 'react';
import { Plus, Check, Upload, CheckCircle2, Building2, X, Download } from 'lucide-react';
import {
  DEPT_BUDGETS,
  EXPENSE_STATUS_STYLES,
  ExpenseApprovalStatus,
  ExpenseCostType,
  ExpenseRecord,
  ExpenseVendor,
  INITIAL_EXPENSES,
  INITIAL_VENDORS,
} from '../data/expensesData';
import { formatCurrency } from '../data/financeData';
import { ThemedSelect } from './ThemedSelect';
import { loadLocalState, saveLocalSlice } from '../lib/localStore';

type ExpensesTab = 'register' | 'reimbursements' | 'vendors' | 'budgets';

const SUB_TABS: { id: ExpensesTab; label: string }[] = [
  { id: 'register', label: 'Expense Register' },
  { id: 'reimbursements', label: 'Reimbursements & Approvals' },
  { id: 'vendors', label: 'Vendors' },
  { id: 'budgets', label: 'Budget vs Actual' },
];

const FOUNDERS = [
  'Rahul Balaskandan',
  'Ronnie A Jeffrey',
  'John Jusvin',
  'Ashwath',
];

interface ExpensesViewProps {
  expenses?: ExpenseRecord[];
  clientNames?: string[];
  onAddExpense?: (rec: ExpenseRecord) => void;
  onUpdateExpenseStatus?: (id: string, status: ExpenseApprovalStatus) => void;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  expenses: externalExpenses,
  clientNames = [],
  onAddExpense,
  onUpdateExpenseStatus,
}) => {
  const [subTab, setSubTab] = useState<ExpensesTab>('register');
  const [localExpenses, setLocalExpenses] = useState<ExpenseRecord[]>(INITIAL_EXPENSES);
  const expenses = externalExpenses ?? localExpenses;
  const [vendors, setVendors] = useState<ExpenseVendor[]>(() =>
    loadLocalState('expenseVendors', INITIAL_VENDORS)
  );
  const [costFilter, setCostFilter] = useState<'All' | ExpenseCostType>('All');
  const [addOpen, setAddOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Add Expense form state
  const [exEntryType, setExEntryType] = useState<'expense' | 'reimbursement' | 'draw' | 'cloud'>('expense');
  const [exVendor, setExVendor] = useState('');
  const [exFounder, setExFounder] = useState(FOUNDERS[0]);
  const [exCat, setExCat] = useState('Operations');
  const [exDept, setExDept] = useState<ExpenseRecord['department']>('Operations');
  const [exType, setExType] = useState<ExpenseCostType>('Variable');
  const [exAmount, setExAmount] = useState('');
  const [exRecurring, setExRecurring] = useState(false);
  const [exReceipt, setExReceipt] = useState('');
  const [exReceiptUrl, setExReceiptUrl] = useState('');
  const [exNote, setExNote] = useState('');
  const [exClient, setExClient] = useState('');

  // Add Vendor state
  const [vName, setVName] = useState('');
  const [vCat, setVCat] = useState('Software');
  const [vEmail, setVEmail] = useState('');

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((c) => (c === msg ? null : c)), 3000);
  };

  const summary = useMemo(() => {
    const total = expenses.filter((e) => e.status !== 'Rejected').reduce((s, e) => s + e.amount, 0);
    const fixed = expenses.filter((e) => e.costType === 'Fixed' && e.status !== 'Rejected').reduce((s, e) => s + e.amount, 0);
    const variable = expenses.filter((e) => e.costType === 'Variable' && e.status !== 'Rejected').reduce((s, e) => s + e.amount, 0);
    const pendingCount = expenses.filter((e) => e.status === 'Pending').length;
    const recurringTotal = expenses.filter((e) => e.recurring).reduce((s, e) => s + e.amount, 0);
    return { total, fixed, variable, pendingCount, recurringTotal };
  }, [expenses]);

  const filtered = useMemo(() => {
    const list = costFilter === 'All' ? expenses : expenses.filter((e) => e.costType === costFilter);
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, costFilter]);

  const liveDeptBudgets = useMemo(() => {
    const actualByDept = new Map<ExpenseRecord['department'], number>();
    for (const e of expenses) {
      if (e.status === 'Rejected') continue;
      actualByDept.set(e.department, (actualByDept.get(e.department) || 0) + e.amount);
    }
    return DEPT_BUDGETS.map((d) => ({
      ...d,
      actual: actualByDept.get(d.department) || 0,
    }));
  }, [expenses]);

  const updateApproval = (id: string, status: ExpenseApprovalStatus) => {
    if (onUpdateExpenseStatus) {
      onUpdateExpenseStatus(id, status);
    } else {
      setLocalExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
    }
    showNotice(`Expense marked ${status}.`);
  };

  const switchEntryType = (next: 'expense' | 'reimbursement' | 'draw' | 'cloud') => {
    setExEntryType(next);
    if (next === 'reimbursement') {
      setExCat('Founder Reimbursement');
      setExDept('Operations');
      setExType('Variable');
      setExRecurring(false);
    } else if (next === 'draw') {
      setExCat('Partner Draw');
      setExDept('Admin & HR');
      setExType('Variable');
      setExRecurring(false);
    } else if (next === 'cloud') {
      setExCat('Infrastructure');
      setExDept('Infrastructure');
      setExType('Variable');
      setExRecurring(true);
    } else {
      setExCat('Operations');
      setExDept('Operations');
      setExType('Variable');
      setExRecurring(false);
    }
  };

  const handleReceiptPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (exReceiptUrl && exReceiptUrl.startsWith('blob:')) {
      URL.revokeObjectURL(exReceiptUrl);
    }
    setExReceipt(file.name);
    setExReceiptUrl(URL.createObjectURL(file));
    e.target.value = '';
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(exAmount) || 0);
    const isFounderEntry = exEntryType === 'reimbursement' || exEntryType === 'draw';
    const vendorLabel = isFounderEntry ? exFounder : exVendor.trim();
    if (!vendorLabel || amt <= 0) return;

    const rec: ExpenseRecord = {
      id: `exp-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      vendor: vendorLabel,
      category: exCat.trim() || 'Operations',
      department: exDept,
      costType: exType,
      amount: amt,
      recurring: exRecurring,
      entryType: exEntryType,
      reimbursement: exEntryType === 'reimbursement',
      employee: isFounderEntry ? exFounder : undefined,
      client: exClient || undefined,
      receiptName: exReceipt || undefined,
      receiptUrl: exReceiptUrl || undefined,
      status: exEntryType === 'draw' ? 'Approved' : 'Pending',
      note:
        exNote.trim() ||
        (exEntryType === 'draw'
          ? 'Partner draw synced to founder statement.'
          : exEntryType === 'reimbursement'
            ? 'Founder reimbursement claim.'
            : exEntryType === 'cloud'
              ? 'Recurring cloud / AI API bill.'
              : 'Submitted for approval.'),
    };
    if (onAddExpense) {
      onAddExpense(rec);
    } else {
      setLocalExpenses((prev) => [rec, ...prev]);
    }
    setAddOpen(false);
    setExVendor('');
    setExAmount('');
    setExReceipt('');
    setExReceiptUrl('');
    setExNote('');
    setExClient('');
    showNotice(
      exEntryType === 'draw'
        ? `Recorded ${formatCurrency(amt, 0)} draw for ${vendorLabel} (synced to Partners).`
        : `Logged ${vendorLabel} (${formatCurrency(amt, 0)}) — updates profit split live.`
    );
  };

  const handleAddVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim()) return;
    setVendors((prev) => {
      const next: ExpenseVendor[] = [
        {
          id: `v-${Date.now()}`,
          name: vName.trim(),
          category: vCat.trim() || 'Vendor',
          contactEmail: vEmail.trim() || 'accounts@vendor.in',
          gstin: '—',
          totalSpentYtd: 0,
          status: 'Active',
        },
        ...prev,
      ];
      saveLocalSlice('expenseVendors', next);
      return next;
    });
    setVName('');
    setVEmail('');
    showNotice('Vendor added to directory.');
  };

  const reimbursements = useMemo(
    () =>
      expenses
        .filter((e) => e.reimbursement || e.status === 'Pending')
        .sort((a, b) => b.date.localeCompare(a.date)),
    [expenses]
  );

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <div role="status" className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-[#0F766E] text-white text-[13px] font-medium shadow-md">
          <span className="inline-flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* KPI Strip */}
      <section className="glass-panel rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Monthly expenses</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#111e22] dark:text-white mt-2">
            {formatCurrency(summary.total, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Fixed costs</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#0F766E] dark:text-[#7ccfd5] mt-2">
            {formatCurrency(summary.fixed, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Variable costs</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#B45309] dark:text-[#F6B95E] mt-2">
            {formatCurrency(summary.variable, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Pending approvals</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#111e22] dark:text-white mt-2">
            {summary.pendingCount}{' '}
            <span className="text-[12px] font-normal text-[#6d8288]">
              · Recurring {formatCurrency(summary.recurringTotal, 0)}
            </span>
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
                      : 'text-[#42585e] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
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
            Log Expense
          </button>
        </div>

        {subTab === 'register' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 flex-wrap">
              {(['All', 'Fixed', 'Variable'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setCostFilter(t)}
                  className={`px-3 py-1 rounded-full text-[12px] font-semibold cursor-pointer ${
                    costFilter === t
                      ? 'bg-[#171B1E] text-white dark:bg-white dark:text-[#111e22]'
                      : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#42585e] dark:text-[#b4c6ca]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="glass-inner rounded-[20px] p-5 overflow-x-auto reditus-scroll">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] text-[#60757b]">
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Vendor / Employee</th>
                    <th className="pb-3 font-medium">Category & Dept</th>
                    <th className="pb-3 font-medium">Type</th>
                    <th className="pb-3 font-medium">Receipt</th>
                    <th className="pb-3 font-medium text-right">Amount</th>
                    <th className="pb-3 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-[#5e7379] dark:text-[#9cb2b7]">
                        No expenses match this filter.{' '}
                        <button
                          type="button"
                          onClick={() => setCostFilter('All')}
                          className="font-semibold text-[#0F766E] dark:text-[#45D1C2] hover:underline cursor-pointer"
                        >
                          Reset filter
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filtered.map((ex) => (
                    <tr key={ex.id}>
                      <td className="py-3.5 pr-3 tabular-nums text-[#52686e] dark:text-[#b4c6ca]">{ex.date}</td>
                      <td className="py-3.5 pr-3">
                        <div className="font-semibold text-[#111e22] dark:text-white">{ex.vendor}</div>
                        <div className="text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7]">{ex.note}</div>
                      </td>
                      <td className="py-3.5 pr-3">
                        <div className="text-[#111e22] dark:text-white">{ex.category}</div>
                        <div className="text-[11px] text-[#6d8288]">{ex.department}</div>
                      </td>
                      <td className="py-3.5 pr-3 text-[12px]">
                        <span className="font-medium text-[#111e22] dark:text-white">{ex.costType}</span>
                        {ex.recurring && <span className="ml-1.5 text-[10.5px] font-semibold text-[#0F766E] dark:text-[#7ccfd5]">· Recurring</span>}
                      </td>
                      <td className="py-3.5 pr-3 text-[12px] text-[#0F766E] dark:text-[#7ccfd5]">
                        {ex.receiptUrl ? (
                          <a
                            href={ex.receiptUrl}
                            download={ex.receiptName || 'receipt'}
                            className="inline-flex items-center gap-1 hover:underline font-medium"
                          >
                            <Download className="w-3 h-3" />
                            {ex.receiptName || 'Download'}
                          </a>
                        ) : (
                          ex.receiptName || '—'
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#111e22] dark:text-white">
                        {formatCurrency(ex.amount, 0)}
                      </td>
                      <td className="py-3.5 text-right">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${EXPENSE_STATUS_STYLES[ex.status]}`}>
                          {ex.status}
                        </span>
                      </td>
                    </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {subTab === 'reimbursements' && (
          <div className="glass-inner rounded-[20px] p-5 overflow-x-auto reditus-scroll">
            <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white mb-3">
              Employee reimbursements & approval workflow
            </h3>
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] text-[#60757b]">
                  <th className="pb-3 font-medium">Claimant / Vendor</th>
                  <th className="pb-3 font-medium">Details & Receipt</th>
                  <th className="pb-3 font-medium text-right">Amount</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
                {reimbursements.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#5e7379] dark:text-[#9cb2b7]">
                      No reimbursements or pending approvals right now.
                    </td>
                  </tr>
                ) : (
                  reimbursements.map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-3.5 pr-3 font-semibold text-[#111e22] dark:text-white">
                      {ex.employee || ex.vendor}
                    </td>
                    <td className="py-3.5 pr-3">
                      <div className="text-[#111e22] dark:text-white">{ex.note}</div>
                      <div className="text-[11.5px] text-[#6d8288]">{ex.category} · {ex.receiptName || 'No receipt'}</div>
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#111e22] dark:text-white">
                      {formatCurrency(ex.amount, 0)}
                    </td>
                    <td className="py-3.5 pr-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${EXPENSE_STATUS_STYLES[ex.status]}`}>
                        {ex.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      {ex.status === 'Pending' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateApproval(ex.id, 'Approved')}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[11.5px] font-medium cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => updateApproval(ex.id, 'Rejected')}
                            className="inline-flex items-center gap-1 h-7 px-3 rounded-full border border-[#C83E2B]/25 bg-[#FEF2F0]/90 hover:bg-[#FEF2F0] dark:bg-[rgba(200,62,43,0.22)] text-[#C83E2B] dark:text-[#F88373] text-[11.5px] font-medium cursor-pointer transition-colors"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[12px] text-[#6d8288]">Reviewed</span>
                      )}
                    </td>
                  </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'vendors' && (
          <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
            <div className="xl:col-span-3 glass-inner rounded-[20px] p-5 overflow-x-auto">
              <div className="flex items-center gap-2 mb-3">
                <Building2 className="w-4 h-4 text-[#0F766E]" />
                <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">Vendor directory</h3>
              </div>
              <table className="w-full text-left border-collapse text-[13px] min-w-[500px]">
                <thead>
                  <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] text-[#60757b]">
                    <th className="pb-2.5 font-medium">Vendor</th>
                    <th className="pb-2.5 font-medium">Category</th>
                    <th className="pb-2.5 font-medium text-right">YTD Spend</th>
                    <th className="pb-2.5 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {vendors.map((v) => (
                    <tr key={v.id}>
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-[#111e22] dark:text-white">{v.name}</div>
                        <div className="text-[11px] text-[#6d8288]">{v.contactEmail} · GSTIN {v.gstin}</div>
                      </td>
                      <td className="py-3 pr-3 text-[#52686e] dark:text-[#b4c6ca]">{v.category}</td>
                      <td className="py-3 px-3 text-right tabular-nums font-semibold text-[#111e22] dark:text-white">
                        {formatCurrency(v.totalSpentYtd, 0)}
                      </td>
                      <td className="py-3 text-right">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${v.status === 'Active' ? EXPENSE_STATUS_STYLES.Approved : 'bg-[#eceeef] text-[#272c30] dark:bg-[#1e2022] dark:text-[#d8dfe2]'}`}>
                          {v.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <form onSubmit={handleAddVendor} className="xl:col-span-2 glass-inner rounded-[20px] p-5 flex flex-col gap-3 h-fit">
              <h4 className="text-[15px] font-semibold text-[#111e22] dark:text-white">Add vendor</h4>
              <input type="text" required value={vName} onChange={(e) => setVName(e.target.value)} placeholder="Vendor name" className="h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
              <input type="text" value={vCat} onChange={(e) => setVCat(e.target.value)} placeholder="Category" className="h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
              <input type="email" value={vEmail} onChange={(e) => setVEmail(e.target.value)} placeholder="Billing email" className="h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
              <button type="submit" className="h-9 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium cursor-pointer">Save Vendor</button>
            </form>
          </div>
        )}

        {subTab === 'budgets' && (
          <div className="glass-inner rounded-[20px] p-5 flex flex-col gap-4">
            <div>
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                Department-wise budget vs actual spending
              </h3>
              <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                Monthly department ceilings compared against recorded spend.
              </p>
            </div>
            <div className="flex flex-col gap-4">
              {liveDeptBudgets.map((d) => {
                const over = d.actual > d.budget;
                const pct = Math.min(100, (d.actual / d.budget) * 100);
                return (
                  <div key={d.department} className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-[13px]">
                      <span className="font-semibold text-[#111e22] dark:text-white">{d.department}</span>
                      <span className="tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                        <strong className={over ? 'text-[#B45309] dark:text-[#F6B95E]' : 'text-[#0F766E] dark:text-[#7ccfd5]'}>
                          {formatCurrency(d.actual, 0)}
                        </strong>{' '}
                        / {formatCurrency(d.budget, 0)}
                        {over && <span className="ml-2 text-[11px] font-semibold text-[#B45309] dark:text-[#F6B95E]">Over budget</span>}
                      </span>
                    </div>
                    <div className="h-3 rounded-full bg-black/[0.05] dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: over ? '#B45309' : '#0F766E' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {addOpen && (
        <div className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setAddOpen(false)}>
          <form onSubmit={handleAddExpense} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-[24px] bg-white/95 dark:bg-[#142228]/95 border border-white dark:border-white/10 shadow-2xl p-6 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-semibold text-[#111e22] dark:text-white">Log expense / payout</h3>
              <button type="button" onClick={() => setAddOpen(false)} className="cursor-pointer"><X className="w-4 h-4 text-[#5b7177]" /></button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'expense', label: 'Expense' },
                  { id: 'reimbursement', label: 'Reimbursement' },
                  { id: 'draw', label: 'Founder Draw' },
                  { id: 'cloud', label: 'Infrastructure' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => switchEntryType(opt.id)}
                  className={`h-8 px-2.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer ${
                    exEntryType === opt.id
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-black/[0.05] dark:bg-white/[0.08] text-[#42585e] dark:text-[#b4c6ca]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {exEntryType === 'reimbursement' || exEntryType === 'draw' ? (
              <ThemedSelect
                value={exFounder}
                onChange={setExFounder}
                ariaLabel="Select founder"
                triggerClassName="rounded-lg"
                options={FOUNDERS.map((f) => ({ value: f, label: f }))}
              />
            ) : (
              <input
                type="text"
                required
                value={exVendor}
                onChange={(e) => setExVendor(e.target.value)}
                placeholder={exEntryType === 'cloud' ? 'e.g. OpenAI API, AWS India' : 'Vendor or payee'}
                className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
              />
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <input type="text" value={exCat} onChange={(e) => setExCat(e.target.value)} placeholder="Category" className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
              <ThemedSelect<ExpenseRecord['department']>
                value={exDept}
                onChange={setExDept}
                ariaLabel="Department"
                triggerClassName="rounded-lg text-[12.5px]"
                options={DEPT_BUDGETS.map((d) => ({ value: d.department, label: d.department }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input type="number" required min={1} value={exAmount} onChange={(e) => setExAmount(e.target.value)} placeholder="Amount (₹)" className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white" />
              <ThemedSelect<ExpenseCostType>
                value={exType}
                onChange={setExType}
                ariaLabel="Cost type"
                triggerClassName="rounded-lg text-[12.5px]"
                options={[
                  { value: 'Variable', label: 'Variable' },
                  { value: 'Fixed', label: 'Fixed' },
                ]}
              />
            </div>
            <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-black/15 dark:border-white/20 text-[12.5px] text-[#42585e] dark:text-[#b4c6ca] cursor-pointer">
              <Upload className="w-4 h-4 text-[#0F766E] shrink-0" />
              <span className="truncate">{exReceipt || 'Upload receipt (PDF, JPG, PNG)'}</span>
              <input type="file" className="sr-only" accept=".pdf,.jpg,.jpeg,.png" onChange={handleReceiptPick} />
            </label>
            <input type="text" value={exNote} onChange={(e) => setExNote(e.target.value)} placeholder="Description / note" className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
            {clientNames.length > 0 && exEntryType !== 'draw' && (
              <ThemedSelect
                value={exClient}
                onChange={setExClient}
                ariaLabel="Allocate to client (optional)"
                triggerClassName="rounded-lg text-[12.5px]"
                options={[
                  { value: '', label: 'General studio overhead', sublabel: 'Not tied to a client' },
                  ...clientNames.map((name) => ({ value: name, label: name })),
                ]}
              />
            )}
            <label className="inline-flex items-center gap-2 text-[12.5px] text-[#42585e] dark:text-[#b4c6ca]">
              <input type="checkbox" checked={exRecurring} onChange={(e) => setExRecurring(e.target.checked)} className="accent-[#0F766E]" />
              Recurring monthly expense
            </label>
            <button type="submit" className="h-10 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium cursor-pointer">
              {exEntryType === 'draw' ? 'Record Founder Draw' : 'Save Expense'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
