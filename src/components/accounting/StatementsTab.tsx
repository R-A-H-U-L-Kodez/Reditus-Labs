import React, { useState } from 'react';
import { Download, CheckCircle2, AlertCircle } from 'lucide-react';
import { ChartAccount } from '../../data/accountingData';
import { formatCurrency } from '../../data/financeData';

interface StatementsTabProps {
  accounts: ChartAccount[];
  balances: Record<string, { debitTotal: number; creditTotal: number; balance: number }>;
}

type StatementKind = 'pnl' | 'balance' | 'cashflow';

export const StatementsTab: React.FC<StatementsTabProps> = ({ accounts, balances }) => {
  const [kind, setKind] = useState<StatementKind>('pnl');

  const byType = (type: ChartAccount['type']) => accounts.filter((a) => a.type === type);
  const sumType = (type: ChartAccount['type']) =>
    byType(type).reduce((s, a) => s + (balances[a.code]?.balance ?? 0), 0);

  const revenueAccounts = byType('Revenue');
  const expenseAccounts = byType('Expense');
  const totalRevenue = sumType('Revenue');
  const totalExpenses = sumType('Expense');
  const netProfit = totalRevenue - totalExpenses;

  const assetAccounts = byType('Asset');
  const liabilityAccounts = byType('Liability');
  const equityAccounts = byType('Equity');
  const totalAssets = sumType('Asset');
  const totalLiabilities = sumType('Liability');
  const baseEquity = sumType('Equity');
  const totalEquity = baseEquity + netProfit;
  const balanceSheetBalanced = Math.abs(totalAssets - (totalLiabilities + totalEquity)) < 1;

  // Cash flow derived from cash accounts 1010, 1020, 1030
  const openingCash =
    (accounts.find((a) => a.code === '1010')?.openingBalance ?? 0) +
    (accounts.find((a) => a.code === '1020')?.openingBalance ?? 0) +
    (accounts.find((a) => a.code === '1030')?.openingBalance ?? 0);
  const closingCash =
    (balances['1010']?.balance ?? 0) +
    (balances['1020']?.balance ?? 0) +
    (balances['1030']?.balance ?? 0);
  const arDelta = (balances['1200']?.balance ?? 0) - (accounts.find((a) => a.code === '1200')?.openingBalance ?? 0);
  const apDelta = (balances['2010']?.balance ?? 0) - (accounts.find((a) => a.code === '2010')?.openingBalance ?? 0);
  const taxDelta = (balances['2200']?.balance ?? 0) - (accounts.find((a) => a.code === '2200')?.openingBalance ?? 0);
  const operatingCf = netProfit - arDelta + apDelta + taxDelta;
  const investingCf = -((balances['1500']?.balance ?? 0) - (accounts.find((a) => a.code === '1500')?.openingBalance ?? 0));
  const financingCf = closingCash - openingCash - operatingCf - investingCf;

  const exportCsv = () => {
    const lines: string[] = ['Statement,Code,Account,Amount (INR)'];
    if (kind === 'pnl') {
      revenueAccounts.forEach((a) =>
        lines.push(`P&L Revenue,${a.code},"${a.name}",${balances[a.code]?.balance ?? 0}`)
      );
      expenseAccounts.forEach((a) =>
        lines.push(`P&L Expense,${a.code},"${a.name}",${balances[a.code]?.balance ?? 0}`)
      );
      lines.push(`P&L Summary,,Net Profit,${netProfit}`);
    } else if (kind === 'balance') {
      assetAccounts.forEach((a) =>
        lines.push(`Asset,${a.code},"${a.name}",${balances[a.code]?.balance ?? 0}`)
      );
      liabilityAccounts.forEach((a) =>
        lines.push(`Liability,${a.code},"${a.name}",${balances[a.code]?.balance ?? 0}`)
      );
      equityAccounts.forEach((a) =>
        lines.push(`Equity,${a.code},"${a.name}",${balances[a.code]?.balance ?? 0}`)
      );
      lines.push(`Equity,,Current Period Earnings,${netProfit}`);
    } else {
      lines.push(`Cash Flow,,Operating Activities,${operatingCf}`);
      lines.push(`Cash Flow,,Investing Activities,${investingCf}`);
      lines.push(`Cash Flow,,Financing & Reserve Adjustments,${financingCf}`);
      lines.push(`Cash Flow,,Ending Cash Balance,${closingCash}`);
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reditus-labs-${kind}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-full bg-white/65 dark:bg-white/10 border border-white/80 dark:border-white/10 self-start">
          {(
            [
              { id: 'pnl', label: 'Profit & Loss' },
              { id: 'balance', label: 'Balance Sheet' },
              { id: 'cashflow', label: 'Cash Flow' },
            ] as { id: StatementKind; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setKind(item.id)}
              className={`px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                kind === item.id
                  ? 'bg-[#0F766E] text-white'
                  : 'text-[#4d6369] dark:text-[#b4c6ca] hover:text-[#142226] dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl bg-white/75 dark:bg-white/10 border border-white/85 dark:border-white/15 text-[13px] font-medium text-[#1b2f35] dark:text-white hover:bg-white dark:hover:bg-white/15 transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {kind === 'pnl' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="glass-subcard rounded-[20px] p-5">
            <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white mb-3">
              Operating Revenue
            </h3>
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
              {revenueAccounts.map((acc) => (
                <div key={acc.code} className="flex items-center justify-between py-2.5 text-[13.5px]">
                  <span className="text-[#23383e] dark:text-[#dce9ec]">
                    <span className="text-[#667b81] dark:text-[#9cb2b7] tabular-nums mr-2 text-[12px]">
                      {acc.code}
                    </span>
                    {acc.name}
                  </span>
                  <span className="font-semibold text-[#111e22] dark:text-white tabular-nums">
                    {formatCurrency(balances[acc.code]?.balance ?? 0, 0)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-3 text-[14px] font-semibold text-[#0F766E] dark:text-[#7ccfd5]">
                <span>Total revenue</span>
                <span className="tabular-nums">{formatCurrency(totalRevenue, 0)}</span>
              </div>
            </div>
          </div>

          <div className="glass-subcard rounded-[20px] p-5 flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white mb-3">
                Operating Expenses
              </h3>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
                {expenseAccounts.map((acc) => (
                  <div key={acc.code} className="flex items-center justify-between py-2.5 text-[13.5px]">
                    <span className="text-[#23383e] dark:text-[#dce9ec]">
                      <span className="text-[#667b81] dark:text-[#9cb2b7] tabular-nums mr-2 text-[12px]">
                        {acc.code}
                      </span>
                      {acc.name}
                    </span>
                    <span className="font-semibold text-[#111e22] dark:text-white tabular-nums">
                      {formatCurrency(balances[acc.code]?.balance ?? 0, 0)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-3 text-[14px] font-semibold text-[#B45309] dark:text-[#F6B95E]">
                  <span>Total expenses</span>
                  <span className="tabular-nums">{formatCurrency(totalExpenses, 0)}</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#E6F4F2] dark:bg-[#0F766E]/25 px-4 py-3.5 flex items-center justify-between">
              <div>
                <div className="text-[12px] font-medium text-[#0F766E] dark:text-[#8de0da]">
                  Net profit (before distribution)
                </div>
                <div className="text-[11.5px] text-[#466368] dark:text-[#b4c6ca] tabular-nums">
                  Margin {totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : '0.0'}%
                </div>
              </div>
              <span className="text-[21px] font-semibold text-[#0F766E] dark:text-white tabular-nums">
                {formatCurrency(netProfit, 0)}
              </span>
            </div>
          </div>
        </div>
      )}

      {kind === 'balance' && (
        <div className="flex flex-col gap-4">
          <div
            className={`inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full text-[12.5px] font-medium ${
              balanceSheetBalanced
                ? 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F766E]/25 dark:text-[#45D1C2]'
                : 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#B45309]/25 dark:text-[#F6B95E]'
            }`}
          >
            {balanceSheetBalanced ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span className="tabular-nums">
              {balanceSheetBalanced
                ? `Balanced: Assets = Liabilities + Equity (${formatCurrency(totalAssets, 0)})`
                : `Out of balance by ${formatCurrency(Math.abs(totalAssets - (totalLiabilities + totalEquity)), 0)}`}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="glass-subcard rounded-[20px] p-5">
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white mb-3">
                Assets
              </h3>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
                {assetAccounts.map((acc) => (
                  <div key={acc.code} className="flex items-center justify-between py-2.5 text-[13.5px]">
                    <span className="text-[#23383e] dark:text-[#dce9ec]">
                      <span className="text-[#667b81] dark:text-[#9cb2b7] tabular-nums mr-2 text-[12px]">
                        {acc.code}
                      </span>
                      {acc.name}
                    </span>
                    <span className="font-semibold text-[#111e22] dark:text-white tabular-nums">
                      {formatCurrency(balances[acc.code]?.balance ?? 0, 0)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-3 text-[14.5px] font-semibold text-[#0F766E] dark:text-[#7ccfd5]">
                  <span>Total assets</span>
                  <span className="tabular-nums">{formatCurrency(totalAssets, 0)}</span>
                </div>
              </div>
            </div>

            <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-5">
              <div>
                <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white mb-2.5">
                  Liabilities
                </h3>
                <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
                  {liabilityAccounts.map((acc) => (
                    <div key={acc.code} className="flex items-center justify-between py-2 text-[13.5px]">
                      <span className="text-[#23383e] dark:text-[#dce9ec]">
                        <span className="text-[#667b81] dark:text-[#9cb2b7] tabular-nums mr-2 text-[12px]">
                          {acc.code}
                        </span>
                        {acc.name}
                      </span>
                      <span className="font-semibold text-[#111e22] dark:text-white tabular-nums">
                        {formatCurrency(balances[acc.code]?.balance ?? 0, 0)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-2.5 text-[13.5px] font-semibold text-[#111e22] dark:text-white">
                    <span>Total liabilities</span>
                    <span className="tabular-nums">{formatCurrency(totalLiabilities, 0)}</span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white mb-2.5">
                  Equity
                </h3>
                <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
                  {equityAccounts.map((acc) => (
                    <div key={acc.code} className="flex items-center justify-between py-2 text-[13.5px]">
                      <span className="text-[#23383e] dark:text-[#dce9ec]">
                        <span className="text-[#667b81] dark:text-[#9cb2b7] tabular-nums mr-2 text-[12px]">
                          {acc.code}
                        </span>
                        {acc.name}
                      </span>
                      <span className="font-semibold text-[#111e22] dark:text-white tabular-nums">
                        {formatCurrency(balances[acc.code]?.balance ?? 0, 0)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between py-2 text-[13.5px]">
                    <span className="text-[#23383e] dark:text-[#dce9ec]">Current period earnings</span>
                    <span className="font-semibold text-[#0F766E] dark:text-[#45D1C2] tabular-nums">
                      {formatCurrency(netProfit, 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2.5 text-[14.5px] font-semibold text-[#0F766E] dark:text-[#7ccfd5]">
                    <span>Total liabilities & equity</span>
                    <span className="tabular-nums">
                      {formatCurrency(totalLiabilities + totalEquity, 0)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {kind === 'cashflow' && (
        <div className="glass-subcard rounded-[20px] p-5 max-w-3xl">
          <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white mb-3">
            Cash Flow Statement (Indirect Method)
          </h3>
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07] text-[13.5px]">
            <div className="flex justify-between py-2.5">
              <span className="text-[#23383e] dark:text-[#dce9ec]">Opening cash balance (1010–1030)</span>
              <span className="font-semibold tabular-nums text-[#111e22] dark:text-white">
                {formatCurrency(openingCash, 0)}
              </span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-[#23383e] dark:text-[#dce9ec]">Cash from operating activities</span>
              <span className="font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2]">
                {operatingCf >= 0 ? '+' : ''}
                {formatCurrency(operatingCf, 0)}
              </span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-[#23383e] dark:text-[#dce9ec]">Change in receivables</span>
              <span className="tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                {-arDelta >= 0 ? '+' : ''}
                {formatCurrency(-arDelta, 0)}
              </span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-[#23383e] dark:text-[#dce9ec]">Change in payables & tax liabilities</span>
              <span className="tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                +{formatCurrency(apDelta + taxDelta, 0)}
              </span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-[#23383e] dark:text-[#dce9ec]">Cash from investing activities</span>
              <span className="tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                {formatCurrency(investingCf, 0)}
              </span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-[#23383e] dark:text-[#dce9ec]">Financing & rounding adjustments</span>
              <span className="tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                {formatCurrency(financingCf, 0)}
              </span>
            </div>
            <div className="flex justify-between pt-3 text-[15px] font-semibold text-[#0F766E] dark:text-[#7ccfd5]">
              <span>Ending cash balance</span>
              <span className="tabular-nums">{formatCurrency(closingCash, 0)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
