import React, { useState, useMemo } from 'react';
import { Check, Lock, Unlock, CheckCircle2, FileText, ShieldCheck } from 'lucide-react';
import {
  INITIAL_CHART_OF_ACCOUNTS,
  INITIAL_JOURNAL_ENTRIES,
  INITIAL_RECONCILIATION,
  INITIAL_TAX_LIABILITIES,
  INITIAL_PERIODS,
  INITIAL_AUDIT_LOGS,
  AR_AGING,
  AP_AGING,
  JournalEntry,
  JournalLine,
  ReconciliationItem,
  TaxLiability,
  FinancialPeriod,
  AuditLogEntry,
  computeAccountBalances,
} from '../data/accountingData';
import { formatCurrency, formatCompactINR } from '../data/financeData';
import { StatementsTab } from './accounting/StatementsTab';
import { LedgerJournalTab } from './accounting/LedgerJournalTab';
import { AccountsTab } from './accounting/AccountsTab';

type AccountingTab = 'statements' | 'ledger' | 'accounts' | 'reconciliation' | 'arap' | 'governance';

const SUB_TABS: { id: AccountingTab; label: string }[] = [
  { id: 'statements', label: 'Statements' },
  { id: 'ledger', label: 'Ledger & Journal' },
  { id: 'accounts', label: 'Accounts & Trial' },
  { id: 'reconciliation', label: 'Reconciliation' },
  { id: 'arap', label: 'AR / AP & Tax' },
  { id: 'governance', label: 'Periods & Audit' },
];

export const AccountingView: React.FC = () => {
  const [subTab, setSubTab] = useState<AccountingTab>('statements');
  const [entries, setEntries] = useState<JournalEntry[]>(INITIAL_JOURNAL_ENTRIES);
  const [reconciliation, setReconciliation] = useState<ReconciliationItem[]>(INITIAL_RECONCILIATION);
  const [taxes, setTaxes] = useState<TaxLiability[]>(INITIAL_TAX_LIABILITIES);
  const [periods, setPeriods] = useState<FinancialPeriod[]>(INITIAL_PERIODS);
  const [activePeriodId, setActivePeriodId] = useState<string>('q3-fy26');
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);

  const accounts = INITIAL_CHART_OF_ACCOUNTS;
  const balances = useMemo(() => computeAccountBalances(accounts, entries), [accounts, entries]);

  const activePeriod = periods.find((p) => p.id === activePeriodId) || periods[2];
  const periodLocked = activePeriod.status === 'Closed';

  const sumByType = (t: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense') =>
    accounts
      .filter((a) => a.type === t)
      .reduce((s, a) => s + (balances[a.code]?.balance ?? 0), 0);

  const totalAssets = sumByType('Asset');
  const totalLiabilities = sumByType('Liability');
  const netProfit = sumByType('Revenue') - sumByType('Expense');
  const totalEquity = sumByType('Equity') + netProfit;
  const netTaxDue = taxes
    .filter((t) => t.status !== 'Filed')
    .reduce((s, t) => s + Math.max(0, t.accrued - t.credit), 0);

  const appendLog = (
    category: AuditLogEntry['category'],
    action: string,
    target: string,
    detail: string
  ) => {
    const now = new Date();
    const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        timestamp: stamp,
        actor: 'Rahul Balaskandan',
        action,
        target,
        detail,
        category,
      },
      ...prev,
    ]);
  };

  const handlePostEntry = (description: string, lines: JournalLine[]) => {
    const nextNum = 41 + entries.length;
    const ref = `JE-2026-0${nextNum}`;
    const totalAmt = lines.reduce((s, l) => s + l.debit, 0);
    const entry: JournalEntry = {
      id: `je-${Date.now()}`,
      ref,
      date: new Date().toISOString().slice(0, 10),
      description,
      periodId: activePeriodId,
      postedBy: 'Rahul Balaskandan',
      lines,
    };
    setEntries((prev) => [entry, ...prev]);
    appendLog('Journal', 'Posted journal entry', ref, `${description} (${formatCurrency(totalAmt, 0)})`);
  };

  const toggleMatch = (id: string) => {
    setReconciliation((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = !item.matched;
        appendLog(
          'Reconciliation',
          next ? 'Matched bank transaction' : 'Unmatched bank transaction',
          item.ref,
          `${item.description} (${formatCurrency(Math.abs(item.bankAmount), 0)})`
        );
        return { ...item, matched: next };
      })
    );
  };

  const markTaxFiled = (id: string) => {
    setTaxes((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        appendLog(
          'Tax',
          'Marked tax filed',
          `${t.taxType} · ${t.period}`,
          `Net remitted ${formatCurrency(Math.max(0, t.accrued - t.credit), 0)}.`
        );
        return { ...t, status: 'Filed' };
      })
    );
  };

  const togglePeriodStatus = (id: string) => {
    setPeriods((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const nextStatus = p.status === 'Open' ? 'Closed' : 'Open';
        appendLog(
          'Period',
          nextStatus === 'Closed' ? 'Closed financial period' : 'Reopened financial period',
          p.label,
          nextStatus === 'Closed'
            ? 'Locked against manual journal postings.'
            : 'Unlocked for adjustments and postings.'
        );
        return {
          ...p,
          status: nextStatus,
          closedBy: nextStatus === 'Closed' ? 'Rahul Balaskandan' : undefined,
        };
      })
    );
  };

  const matchedCount = reconciliation.filter((r) => r.matched).length;
  const unmatchedTotal = reconciliation
    .filter((r) => !r.matched)
    .reduce((s, r) => s + Math.abs(r.bankAmount), 0);

  return (
    <div className="flex flex-col gap-5">
      {/* Control Centre KPI Summary */}
      <section className="glass-surface rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Total assets</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#111e22] dark:text-white tabular-nums mt-2">
            {formatCurrency(totalAssets, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Total liabilities</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#111e22] dark:text-white tabular-nums mt-2">
            {formatCurrency(totalLiabilities, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Owner’s equity</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#0F766E] dark:text-[#7ccfd5] tabular-nums mt-2">
            {formatCurrency(totalEquity, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Open tax due</span>
            <span className="text-[11px] font-semibold text-[#b45309] dark:text-[#f8c492]">{activePeriod.label}</span>
          </div>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tracking-[-0.03em] text-[#111e22] dark:text-white tabular-nums mt-2">
            {formatCurrency(netTaxDue, 0)}
          </span>
        </div>
      </section>

      {/* Main Accounting Workspace */}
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

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={activePeriodId}
              aria-label="Active financial period"
              onChange={(e) => setActivePeriodId(e.target.value)}
              className="h-9 px-3 rounded-xl bg-white/80 dark:bg-white/10 border border-white dark:border-white/15 text-[12.5px] font-medium text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            >
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} ({p.status})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => togglePeriodStatus(activePeriodId)}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-[12.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                periodLocked
                  ? 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#B45309]/25 dark:text-[#F6B95E]'
                  : 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F766E]/25 dark:text-[#8ce0da]'
              }`}
            >
              {periodLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              {periodLocked ? 'Locked' : 'Open'}
            </button>
          </div>
        </div>

        {/* Sub-Tab Content */}
        {subTab === 'statements' && <StatementsTab accounts={accounts} balances={balances} />}

        {subTab === 'ledger' && (
          <LedgerJournalTab
            accounts={accounts}
            entries={entries}
            periodLocked={periodLocked}
            onPostEntry={handlePostEntry}
          />
        )}

        {subTab === 'accounts' && <AccountsTab accounts={accounts} balances={balances} />}

        {subTab === 'reconciliation' && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="glass-subcard rounded-2xl p-4">
                <div className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">Matched items</div>
                <div className="text-[22px] font-semibold text-[#0F766E] dark:text-[#7ccfd5] tabular-nums mt-1">
                  {matchedCount} / {reconciliation.length}
                </div>
              </div>
              <div className="glass-subcard rounded-2xl p-4">
                <div className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">Unreconciled volume</div>
                <div className="text-[22px] font-semibold text-[#111e22] dark:text-white tabular-nums mt-1">
                  {formatCurrency(unmatchedTotal, 0)}
                </div>
              </div>
              <div className="glass-subcard rounded-2xl p-4">
                <div className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">Bank vs book variance</div>
                <div className="text-[22px] font-semibold text-[#0F766E] dark:text-[#45D1C2] tabular-nums mt-1">
                  ₹0
                </div>
              </div>
            </div>

            <div className="glass-subcard rounded-[20px] p-5 overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[660px]">
                <thead>
                  <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
                    <th className="pb-3 font-medium">Match</th>
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Bank Description</th>
                    <th className="pb-3 font-medium">Ledger Ref</th>
                    <th className="pb-3 font-medium text-right">Bank Feed</th>
                    <th className="pb-3 font-medium text-right">Book Entry</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13.5px]">
                  {reconciliation.map((item) => (
                    <tr key={item.id} className="hover:bg-white/35 dark:hover:bg-white/[0.04]">
                      <td className="py-3">
                        <button
                          type="button"
                          onClick={() => toggleMatch(item.id)}
                          aria-label={item.matched ? 'Unmatch item' : 'Reconcile item'}
                          className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                            item.matched
                              ? 'bg-[#0F766E] border-[#0F766E] text-white'
                              : 'bg-white/80 dark:bg-white/10 border-black/15 dark:border-white/20 hover:border-[#0F766E]'
                          }`}
                        >
                          {item.matched && <Check className="w-3.5 h-3.5" />}
                        </button>
                      </td>
                      <td className="py-3 tabular-nums text-[#5e7379] dark:text-[#9ab0b5]">
                        {item.date}
                      </td>
                      <td className="py-3 font-medium text-[#111e22] dark:text-white">
                        {item.description}
                      </td>
                      <td className="py-3 tabular-nums text-[#0F766E] dark:text-[#7ccfd5] font-medium">
                        {item.ref}
                      </td>
                      <td
                        className={`py-3 text-right tabular-nums font-semibold ${
                          item.bankAmount >= 0
                            ? 'text-[#0F766E] dark:text-[#45D1C2]'
                            : 'text-[#111e22] dark:text-white'
                        }`}
                      >
                        {item.bankAmount >= 0
                          ? formatCurrency(item.bankAmount, 0)
                          : `- ${formatCurrency(Math.abs(item.bankAmount), 0)}`}
                      </td>
                      <td className="py-3 text-right tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                        {item.bookAmount >= 0
                          ? formatCurrency(item.bookAmount, 0)
                          : `- ${formatCurrency(Math.abs(item.bookAmount), 0)}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {subTab === 'arap' && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="glass-subcard rounded-[20px] p-5">
                <div className="flex items-baseline justify-between mb-4">
                  <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                    Accounts receivable aging
                  </h3>
                  <span className="text-[13px] font-semibold text-[#0F766E] dark:text-[#7ccfd5] tabular-nums">
                    {formatCompactINR(AR_AGING.reduce((s, a) => s + a.amount, 0))}
                  </span>
                </div>
                <div className="flex flex-col gap-3">
                  {AR_AGING.map((b) => (
                    <div key={b.bucket} className="flex flex-col gap-1">
                      <div className="flex justify-between text-[13px]">
                        <span className="text-[#263c42] dark:text-[#dce9ec]">
                          {b.bucket}{' '}
                          <span className="text-[#6d8288] dark:text-[#9ab0b5]">· {b.count} inv</span>
                        </span>
                        <span className="font-semibold tabular-nums text-[#111e22] dark:text-white">
                          {formatCurrency(b.amount, 0)}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-black/[0.05] dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, (b.amount / 350000) * 100)}%`,
                            backgroundColor: b.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-subcard rounded-[20px] p-5">
                <div className="flex items-baseline justify-between mb-4">
                  <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                    Accounts payable aging
                  </h3>
                  <span className="text-[13px] font-semibold text-[#B45309] dark:text-[#F6B95E] tabular-nums">
                    {formatCompactINR(AP_AGING.reduce((s, a) => s + a.amount, 0))}
                  </span>
                </div>
                <div className="flex flex-col gap-3">
                  {AP_AGING.map((b) => (
                    <div key={b.bucket} className="flex flex-col gap-1">
                      <div className="flex justify-between text-[13px]">
                        <span className="text-[#263c42] dark:text-[#dce9ec]">
                          {b.bucket}{' '}
                          <span className="text-[#6d8288] dark:text-[#9ab0b5]">· {b.count} bills</span>
                        </span>
                        <span className="font-semibold tabular-nums text-[#111e22] dark:text-white">
                          {formatCurrency(b.amount, 0)}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-black/[0.05] dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, (b.amount / 350000) * 100)}%`,
                            backgroundColor: b.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="glass-subcard rounded-[20px] p-5 overflow-x-auto">
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white mb-3">
                Tax liability tracking
              </h3>
              <table className="w-full text-left border-collapse min-w-[660px]">
                <thead>
                  <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
                    <th className="pb-3 font-medium">Tax Obligation</th>
                    <th className="pb-3 font-medium">Period</th>
                    <th className="pb-3 font-medium text-right">Accrued</th>
                    <th className="pb-3 font-medium text-right">Input Credit</th>
                    <th className="pb-3 font-medium text-right">Net Payable</th>
                    <th className="pb-3 font-medium">Due Date</th>
                    <th className="pb-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13.5px]">
                  {taxes.map((t) => {
                    const net = Math.max(0, t.accrued - t.credit);
                    return (
                      <tr key={t.id}>
                        <td className="py-3 font-semibold text-[#111e22] dark:text-white">{t.taxType}</td>
                        <td className="py-3 text-[#52686e] dark:text-[#b4c6ca]">{t.period}</td>
                        <td className="py-3 text-right tabular-nums text-[#111e22] dark:text-white">
                          {formatCurrency(t.accrued, 0)}
                        </td>
                        <td className="py-3 text-right tabular-nums text-[#0F766E] dark:text-[#45D1C2]">
                          {t.credit > 0 ? `- ${formatCurrency(t.credit, 0)}` : '—'}
                        </td>
                        <td className="py-3 text-right tabular-nums font-semibold text-[#111e22] dark:text-white">
                          {formatCurrency(net, 0)}
                        </td>
                        <td className="py-3 tabular-nums text-[#5e7379] dark:text-[#9ab0b5]">{t.dueDate}</td>
                        <td className="py-3 text-right">
                          {t.status === 'Filed' ? (
                            <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0F766E] dark:text-[#45D1C2]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Filed
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => markTaxFiled(t.id)}
                              className="px-3 py-1 rounded-lg bg-[#0F766E] hover:bg-[#0c605a] text-white text-[12px] font-semibold cursor-pointer"
                            >
                              Mark Filed
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {subTab === 'governance' && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
            <div className="lg:col-span-2 glass-subcard rounded-[20px] p-5">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-4 h-4 text-[#0F766E] dark:text-[#7ccfd5]" />
                <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                  Financial periods
                </h3>
              </div>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
                {periods.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <div className="text-[14px] font-semibold text-[#111e22] dark:text-white">
                        {p.label}
                      </div>
                      <div className="text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                        {p.range}
                        {p.closedBy ? ` · Closed by ${p.closedBy}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePeriodStatus(p.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                        p.status === 'Closed'
                          ? 'bg-black/[0.06] dark:bg-white/10 text-[#1c3036] dark:text-white hover:bg-black/[0.1]'
                          : 'bg-[#0F766E] text-white hover:bg-[#0c605a]'
                      }`}
                    >
                      {p.status === 'Closed' ? (
                        <>
                          <Unlock className="w-3 h-3" />
                          Reopen
                        </>
                      ) : (
                        <>
                          <Lock className="w-3 h-3" />
                          Close Period
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-3 glass-subcard rounded-[20px] p-5">
              <div className="flex items-center gap-2 mb-4">
                <ShieldCheck className="w-4 h-4 text-[#0F766E] dark:text-[#7ccfd5]" />
                <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                  Accounting audit trail
                </h3>
              </div>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07] max-h-[340px] overflow-y-auto reditus-scroll pr-1">
                {auditLogs.map((log) => (
                  <div key={log.id} className="py-3 flex flex-col gap-0.5">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-semibold text-[#111e22] dark:text-white">
                        {log.action} · <span className="text-[#0F766E] dark:text-[#7ccfd5]">{log.target}</span>
                      </span>
                      <span className="text-[11px] text-[#667b81] dark:text-[#9cb2b7] tabular-nums shrink-0">
                        {log.timestamp}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-[#4e656b] dark:text-[#b4c6ca]">{log.detail}</p>
                    <span className="text-[11px] text-[#6d8288] dark:text-[#8ea5aa]">
                      {log.actor} · {log.category}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
