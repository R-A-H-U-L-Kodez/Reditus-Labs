import React, { useState, useMemo } from 'react';
import { Plus, Trash2, Search, CheckCircle2, AlertCircle, Lock } from 'lucide-react';
import { ChartAccount, JournalEntry, JournalLine } from '../../data/accountingData';
import { formatCurrency } from '../../data/financeData';

interface LedgerJournalTabProps {
  accounts: ChartAccount[];
  entries: JournalEntry[];
  periodLocked: boolean;
  onPostEntry: (description: string, lines: JournalLine[]) => void;
}

export const LedgerJournalTab: React.FC<LedgerJournalTabProps> = ({
  accounts,
  entries,
  periodLocked,
  onPostEntry,
}) => {
  const [search, setSearch] = useState('');
  const [showComposer, setShowComposer] = useState(false);
  const [description, setDescription] = useState('');
  const [lines, setLines] = useState<JournalLine[]>([
    { accountCode: '5020', debit: 25000, credit: 0 },
    { accountCode: '1010', debit: 0, credit: 25000 },
  ]);

  const totalDebit = lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
  const totalCredit = lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
  const isBalanced = totalDebit > 0 && Math.abs(totalDebit - totalCredit) < 0.01;

  const accountMap = useMemo(() => {
    const m: Record<string, string> = {};
    for (const a of accounts) m[a.code] = a.name;
    return m;
  }, [accounts]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (je) =>
        je.ref.toLowerCase().includes(q) ||
        je.description.toLowerCase().includes(q) ||
        je.lines.some((l) => (accountMap[l.accountCode] || '').toLowerCase().includes(q))
    );
  }, [entries, search, accountMap]);

  const updateLine = (idx: number, patch: Partial<JournalLine>) => {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isBalanced || !description.trim() || periodLocked) return;
    onPostEntry(
      description.trim(),
      lines.map((l) => ({
        accountCode: l.accountCode,
        debit: Number(l.debit) || 0,
        credit: Number(l.credit) || 0,
      }))
    );
    setDescription('');
    setLines([
      { accountCode: '5020', debit: 0, credit: 0 },
      { accountCode: '1010', debit: 0, credit: 0 },
    ]);
    setShowComposer(false);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#5b7177] dark:text-[#a8bcc0] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter general ledger by ref, account, or memo..."
            className="w-full h-9 pl-10 pr-4 rounded-xl bg-white/75 dark:bg-white/10 border border-white/85 dark:border-white/12 text-[13px] text-[#111e22] dark:text-white placeholder:text-[#748a90] focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
          />
        </div>

        <button
          type="button"
          disabled={periodLocked}
          onClick={() => setShowComposer((s) => !s)}
          className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0c605a] disabled:opacity-50 disabled:cursor-not-allowed text-white text-[13px] font-semibold transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          {periodLocked ? <Lock className="w-3.5 h-3.5" /> : <Plus className="w-4 h-4" />}
          {periodLocked ? 'Period Locked' : 'New Journal Entry'}
        </button>
      </div>

      {/* Double-Entry Manual Journal Composer */}
      {showComposer && !periodLocked && (
        <form onSubmit={handleSubmit} className="glass-subcard rounded-[20px] p-5 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
              Manual double-entry journal
            </h3>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold tabular-nums ${
                isBalanced
                  ? 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F766E]/25 dark:text-[#45D1C2]'
                  : 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#B45309]/25 dark:text-[#F6B95E]'
              }`}
            >
              {isBalanced ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
              {isBalanced
                ? `Balanced · ${formatCurrency(totalDebit, 0)}`
                : `Difference · ${formatCurrency(Math.abs(totalDebit - totalCredit), 0)}`}
            </span>
          </div>

          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Journal description (e.g. Monthly server renewal accrued)"
            className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#162328] border border-black/10 dark:border-white/15 text-[13.5px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
          />

          <div className="flex flex-col gap-2">
            {lines.map((line, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-[1fr_140px_140px_36px] gap-2 items-center">
                <select
                  value={line.accountCode}
                  aria-label="Account"
                  onChange={(e) => updateLine(idx, { accountCode: e.target.value })}
                  className="h-9 px-3 rounded-lg bg-white dark:bg-[#162328] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                >
                  {accounts.map((acc) => (
                    <option key={acc.code} value={acc.code}>
                      {acc.code} · {acc.name} ({acc.type})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={line.debit || ''}
                  placeholder="Debit ₹"
                  onChange={(e) =>
                    updateLine(idx, { debit: Number(e.target.value) || 0, credit: 0 })
                  }
                  className="h-9 px-3 rounded-lg bg-white dark:bg-[#162328] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                />
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={line.credit || ''}
                  placeholder="Credit ₹"
                  onChange={(e) =>
                    updateLine(idx, { credit: Number(e.target.value) || 0, debit: 0 })
                  }
                  className="h-9 px-3 rounded-lg bg-white dark:bg-[#162328] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                />
                <button
                  type="button"
                  disabled={lines.length <= 2}
                  onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Remove line"
                  className="h-9 w-9 rounded-lg flex items-center justify-center text-[#6c8086] hover:text-[#B45309] disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() =>
                setLines((prev) => [...prev, { accountCode: '1010', debit: 0, credit: 0 }])
              }
              className="text-[12.5px] font-semibold text-[#0F766E] dark:text-[#7ccfd5] hover:underline cursor-pointer"
            >
              + Add split line
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowComposer(false)}
                className="h-9 px-3.5 rounded-xl bg-black/[0.05] dark:bg-white/10 text-[13px] font-medium text-[#22363c] dark:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!isBalanced || !description.trim()}
                className="h-9 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0c605a] disabled:opacity-45 disabled:cursor-not-allowed text-white text-[13px] font-semibold cursor-pointer"
              >
                Post to Ledger
              </button>
            </div>
          </div>
        </form>
      )}

      {/* General Ledger Table */}
      <div className="glass-subcard rounded-[20px] p-5 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
              <th className="pb-3 font-medium">Date & Ref</th>
              <th className="pb-3 font-medium">Description / Account</th>
              <th className="pb-3 font-medium">Posted by</th>
              <th className="pb-3 font-medium text-right">Debit</th>
              <th className="pb-3 font-medium text-right">Credit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07] text-[13px]">
            {filteredEntries.map((je) => (
              <React.Fragment key={je.id}>
                <tr className="bg-black/[0.02] dark:bg-white/[0.03]">
                  <td className="py-2.5 pr-3 tabular-nums">
                    <div className="font-semibold text-[#111e22] dark:text-white">{je.ref}</div>
                    <div className="text-[11.5px] text-[#667b81] dark:text-[#9ab0b5]">{je.date}</div>
                  </td>
                  <td className="py-2.5 font-semibold text-[#172b31] dark:text-white">
                    {je.description}
                  </td>
                  <td className="py-2.5 text-[#5e7379] dark:text-[#9ab0b5]">{je.postedBy}</td>
                  <td className="py-2.5 text-right" />
                  <td className="py-2.5 text-right" />
                </tr>
                {je.lines.map((line, i) => (
                  <tr key={`${je.id}-${i}`} className="hover:bg-white/30 dark:hover:bg-white/[0.03]">
                    <td className="py-2 pl-3 text-[11.5px] text-[#667b81] dark:text-[#9ab0b5] tabular-nums">
                      {line.accountCode}
                    </td>
                    <td className="py-2 text-[#2c4349] dark:text-[#d5e4e7]">
                      {accountMap[line.accountCode] || line.accountCode}
                    </td>
                    <td className="py-2" />
                    <td className="py-2 text-right tabular-nums text-[#111e22] dark:text-white font-medium">
                      {line.debit > 0 ? formatCurrency(line.debit, 0) : '—'}
                    </td>
                    <td className="py-2 text-right tabular-nums text-[#111e22] dark:text-white font-medium">
                      {line.credit > 0 ? formatCurrency(line.credit, 0) : '—'}
                    </td>
                  </tr>
                ))}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
