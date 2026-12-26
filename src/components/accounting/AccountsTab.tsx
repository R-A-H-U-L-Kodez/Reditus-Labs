import React, { useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { ChartAccount } from '../../data/accountingData';
import { formatCurrency } from '../../data/financeData';

interface AccountsTabProps {
  accounts: ChartAccount[];
  balances: Record<string, { debitTotal: number; creditTotal: number; balance: number }>;
}

export const AccountsTab: React.FC<AccountsTabProps> = ({ accounts, balances }) => {
  const [subview, setSubview] = useState<'coa' | 'trial'>('coa');

  const trialRows = accounts.map((acc) => {
    const bal = balances[acc.code]?.balance ?? 0;
    const debit = acc.normalBalance === 'Debit' ? Math.max(0, bal) : Math.max(0, -bal);
    const credit = acc.normalBalance === 'Credit' ? Math.max(0, bal) : Math.max(0, -bal);
    return { acc, debit, credit };
  });

  const totalDr = trialRows.reduce((s, r) => s + r.debit, 0);
  const totalCr = trialRows.reduce((s, r) => s + r.credit, 0);
  const balanced = Math.abs(totalDr - totalCr) < 1;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-full bg-white/65 dark:bg-white/10 border border-white/80 dark:border-white/10 self-start">
          <button
            type="button"
            onClick={() => setSubview('coa')}
            className={`px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
              subview === 'coa'
                ? 'bg-[#0F766E] text-white'
                : 'text-[#4d6369] dark:text-[#b4c6ca] hover:text-[#142226] dark:hover:text-white'
            }`}
          >
            Chart of accounts
          </button>
          <button
            type="button"
            onClick={() => setSubview('trial')}
            className={`px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
              subview === 'trial'
                ? 'bg-[#0F766E] text-white'
                : 'text-[#4d6369] dark:text-[#b4c6ca] hover:text-[#142226] dark:hover:text-white'
            }`}
          >
            Trial balance
          </button>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold tabular-nums self-start sm:self-auto ${
            balanced
              ? 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F766E]/25 dark:text-[#45D1C2]'
              : 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#B45309]/25 dark:text-[#F6B95E]'
          }`}
        >
          {balanced ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
          {balanced ? 'Trial balance matches' : `Variance: ${formatCurrency(Math.abs(totalDr - totalCr), 0)}`}
        </span>
      </div>

      {subview === 'coa' ? (
        <div className="glass-subcard rounded-[20px] p-5 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
                <th className="pb-3 font-medium">Code</th>
                <th className="pb-3 font-medium">Account Name</th>
                <th className="pb-3 font-medium">Type</th>
                <th className="pb-3 font-medium">Normal Balance</th>
                <th className="pb-3 font-medium text-right">Current Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13.5px]">
              {accounts.map((acc) => (
                <tr key={acc.code} className="hover:bg-white/35 dark:hover:bg-white/[0.04]">
                  <td className="py-3 tabular-nums font-semibold text-[#0F766E] dark:text-[#7ccfd5]">
                    {acc.code}
                  </td>
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-[#111e22] dark:text-white">{acc.name}</div>
                    <div className="text-[11.5px] text-[#667b81] dark:text-[#9ab0b5]">
                      {acc.description}
                    </div>
                  </td>
                  <td className="py-3 text-[#4d6369] dark:text-[#b4c6ca]">{acc.type}</td>
                  <td className="py-3 text-[#5e7379] dark:text-[#9ab0b5]">{acc.normalBalance}</td>
                  <td className="py-3 text-right font-semibold tabular-nums text-[#111e22] dark:text-white">
                    {formatCurrency(balances[acc.code]?.balance ?? 0, 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="glass-subcard rounded-[20px] p-5 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
                <th className="pb-3 font-medium">Code</th>
                <th className="pb-3 font-medium">Account</th>
                <th className="pb-3 font-medium">Type</th>
                <th className="pb-3 font-medium text-right">Debit</th>
                <th className="pb-3 font-medium text-right">Credit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13.5px]">
              {trialRows.map(({ acc, debit, credit }) => (
                <tr key={acc.code} className="hover:bg-white/35 dark:hover:bg-white/[0.04]">
                  <td className="py-2.5 tabular-nums text-[#0F766E] dark:text-[#7ccfd5] font-medium">
                    {acc.code}
                  </td>
                  <td className="py-2.5 font-medium text-[#111e22] dark:text-white">{acc.name}</td>
                  <td className="py-2.5 text-[#5e7379] dark:text-[#9ab0b5]">{acc.type}</td>
                  <td className="py-2.5 text-right tabular-nums text-[#111e22] dark:text-white">
                    {debit > 0 ? formatCurrency(debit, 0) : '—'}
                  </td>
                  <td className="py-2.5 text-right tabular-nums text-[#111e22] dark:text-white">
                    {credit > 0 ? formatCurrency(credit, 0) : '—'}
                  </td>
                </tr>
              ))}
              <tr className="bg-black/[0.03] dark:bg-white/[0.05] font-semibold text-[14px]">
                <td className="py-3 pl-1" colSpan={3}>
                  Total trial balance
                </td>
                <td className="py-3 text-right tabular-nums text-[#0F766E] dark:text-[#7ccfd5]">
                  {formatCurrency(totalDr, 0)}
                </td>
                <td className="py-3 text-right tabular-nums text-[#0F766E] dark:text-[#7ccfd5]">
                  {formatCurrency(totalCr, 0)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
