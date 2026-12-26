import React, { useMemo, useState } from 'react';
import { Plus, Check, X, Upload, CheckCircle2, Building2 } from 'lucide-react';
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

type ExpensesTab = 'register' | 'reimbursements' | 'vendors' | 'budgets';

const SUB_TABS: { id: ExpensesTab; label: string }[] = [
  { id: 'register', label: 'Expense Register' },
  { id: 'reimbursements', label: 'Reimbursements & Approvals' },
  { id: 'vendors', label: 'Vendors' },
  { id: 'budgets', label: 'Budget vs Actual' },
];

export const ExpensesView: React.FC = () => {
  const [subTab, setSubTab] = useState<ExpensesTab>('register');
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(INITIAL_EXPENSES);
  const [vendors, setVendors] = useState<ExpenseVendor[]>(INITIAL_VENDORS);
  const [costFilter, setCostFilter] = useState<'All' | ExpenseCostType>('All');
  const [addOpen, setAddOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Add Expense form state
  const [exVendor, setExVendor] = useState('');
  const [exCat, setExCat] = useState('Operations');
  const [exDept, setExDept] = useState<ExpenseRecord['department']>('Operations');
  const [exType, setExType] = useState<ExpenseCostType>('Variable');
  const [exAmount, setExAmount] = useState('');
  const [exRecurring, setExRecurring] = useState(false);
  const [exReceipt, setExReceipt] = useState('');
  const [exNote, setExNote] = useState('');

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
    if (costFilter === 'All') return expenses;
    return expenses.filter((e) => e.costType === costFilter);
  }, [expenses, costFilter]);

  const updateApproval = (id: string, status: ExpenseApprovalStatus) => {
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
    showNotice(`Expense marked ${status}.`);
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(exAmount) || 0);
    if (!exVendor.trim() || amt <= 0) return;
    const rec: ExpenseRecord = {
      id: `exp-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      vendor: exVendor.trim(),
      category: exCat.trim() || 'Operations',
      department: exDept,
      costType: exType,
      amount: amt,
      recurring: exRecurring,
      receiptName: exReceipt || undefined,
      status: 'Pending',
      note: exNote.trim() || 'Submitted for approval.',
    };
    setExpenses((prev) => [rec, ...prev]);
    setAddOpen(false);
    setExVendor('');
    setExAmount('');
    setExReceipt('');
    setExNote('');
    showNotice(`Logged expense for ${rec.vendor} (Pending approval).`);
  };

  const handleAddVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim()) return;
    setVendors((prev) => [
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
    ]);
    setVName('');
    setVEmail('');
    showNotice('Vendor added to directory.');
  };

  const reimbursements = expenses.filter((e) => e.reimbursement || e.status === 'Pending');

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <div role="status" className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-[#0F766E] text-white text-[13px] font-medium shadow-md">
          <span className="inline-flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* KPI Strip */}
      <section className="glass-surface rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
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

      <section className="glass-surface rounded-[24px] p-5 lg:p-6 flex flex-col gap-5">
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
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0c605a] text-white text-[13px] font-semibold cursor-pointer whitespace-nowrap"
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
            <div className="glass-subcard rounded-[20px] p-5 overflow-x-auto reditus-scroll">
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
                  {filtered.map((ex) => (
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
                        {ex.receiptName || '—'}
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
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {subTab === 'reimbursements' && (
          <div className="glass-subcard rounded-[20px] p-5 overflow-x-auto reditus-scroll">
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
                {reimbursements.map((ex) => (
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
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[#0F766E] text-white text-[11.5px] font-semibold cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => updateApproval(ex.id, 'Rejected')}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E] text-[11.5px] font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[12px] text-[#6d8288]">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'vendors' && (
          <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
            <div className="xl:col-span-3 glass-subcard rounded-[20px] p-5 overflow-x-auto">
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
            <form onSubmit={handleAddVendor} className="xl:col-span-2 glass-subcard rounded-[20px] p-5 flex flex-col gap-3 h-fit">
              <h4 className="text-[15px] font-semibold text-[#111e22] dark:text-white">Add vendor</h4>
              <input type="text" required value={vName} onChange={(e) => setVName(e.target.value)} placeholder="Vendor name" className="h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
              <input type="text" value={vCat} onChange={(e) => setVCat(e.target.value)} placeholder="Category" className="h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
              <input type="email" value={vEmail} onChange={(e) => setVEmail(e.target.value)} placeholder="Billing email" className="h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
              <button type="submit" className="h-9 rounded-xl bg-[#0F766E] text-white text-[13px] font-semibold cursor-pointer">Save Vendor</button>
            </form>
          </div>
        )}

        {subTab === 'budgets' && (
          <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-4">
            <div>
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                Department-wise budget vs actual spending
              </h3>
              <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                Monthly department ceilings compared against recorded spend.
              </p>
            </div>
            <div className="flex flex-col gap-4">
              {DEPT_BUDGETS.map((d) => {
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
                        {over && <span className="ml-2 text-[11px] font-semibold text-[#B45309]">Over budget</span>}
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
              <h3 className="text-[18px] font-semibold text-[#111e22] dark:text-white">Log expense</h3>
              <button type="button" onClick={() => setAddOpen(false)} className="cursor-pointer"><X className="w-4 h-4 text-[#5b7177]" /></button>
            </div>
            <input type="text" required value={exVendor} onChange={(e) => setExVendor(e.target.value)} placeholder="Vendor or employee" className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
            <div className="grid grid-cols-2 gap-2.5">
              <input type="text" value={exCat} onChange={(e) => setExCat(e.target.value)} placeholder="Category" className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
              <select value={exDept} onChange={(e) => setExDept(e.target.value as ExpenseRecord['department'])} className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[12.5px] text-[#111e22] dark:text-white">
                {DEPT_BUDGETS.map((d) => <option key={d.department} value={d.department}>{d.department}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input type="number" required min={1} value={exAmount} onChange={(e) => setExAmount(e.target.value)} placeholder="Amount (₹)" className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white" />
              <select value={exType} onChange={(e) => setExType(e.target.value as ExpenseCostType)} className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[12.5px] text-[#111e22] dark:text-white">
                <option value="Variable">Variable</option>
                <option value="Fixed">Fixed</option>
              </select>
            </div>
            <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-black/15 dark:border-white/20 text-[12.5px] text-[#42585e] dark:text-[#b4c6ca] cursor-pointer">
              <Upload className="w-4 h-4 text-[#0F766E]" />
              <span>{exReceipt || 'Upload receipt (PDF, JPG, PNG)'}</span>
              <input type="file" className="sr-only" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setExReceipt(e.target.files?.[0]?.name || '')} />
            </label>
            <input type="text" value={exNote} onChange={(e) => setExNote(e.target.value)} placeholder="Description / note" className="h-9 px-3 rounded-lg bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
            <label className="inline-flex items-center gap-2 text-[12.5px] text-[#42585e] dark:text-[#b4c6ca]">
              <input type="checkbox" checked={exRecurring} onChange={(e) => setExRecurring(e.target.checked)} className="accent-[#0F766E]" />
              Recurring monthly expense
            </label>
            <button type="submit" className="h-10 rounded-xl bg-[#0F766E] text-white text-[13px] font-semibold cursor-pointer">Save Expense</button>
          </form>
        </div>
      )}
    </div>
  );
};
