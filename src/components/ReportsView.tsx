import React, { useMemo, useState } from 'react';
import { FileDown, FileSpreadsheet, Printer, Calendar, CheckCircle2 } from 'lucide-react';
import { formatCurrency } from '../data/financeData';

type ReportCategory = 'Financial' | 'Sales' | 'Clients' | 'Operations' | 'Expenses' | 'Partners';

interface ReportRow {
  metric: string;
  periodValue: number | string;
  previousValue: number | string;
  variance: string;
  isCurrency?: boolean;
}

const DATE_PRESETS: { id: '30d' | '90d' | 'q3' | 'ytd'; label: string; scale: number }[] = [
  { id: '30d', label: 'Last 30 days', scale: 1 },
  { id: '90d', label: 'Last 90 days', scale: 2.85 },
  { id: 'q3', label: 'Q3 FY26', scale: 3.1 },
  { id: 'ytd', label: 'FY26 YTD', scale: 8.6 },
];

const CATEGORIES: ReportCategory[] = [
  'Financial',
  'Sales',
  'Clients',
  'Operations',
  'Expenses',
  'Partners',
];

const REPORT_DESCRIPTIONS: Record<ReportCategory, string> = {
  Financial: 'Revenue, profit, and cash flow statement summary',
  Sales: 'Conversion rate, pipeline value, and weighted forecasts',
  Clients: 'Lifetime value, retention rate, and account profitability',
  Operations: 'Project margins, delivery velocity, and resource utilisation',
  Expenses: 'Spending trends, fixed vs variable mix, and budget variance',
  Partners: 'Profit entitlements, withdrawals, and pending settlements',
};

function buildRows(cat: ReportCategory, scale: number): ReportRow[] {
  const s = (v: number) => Math.round(v * scale);
  switch (cat) {
    case 'Financial':
      return [
        { metric: 'Gross Revenue', periodValue: s(1845000), previousValue: s(1690000), variance: '+9.2%', isCurrency: true },
        { metric: 'Operating Expenses', periodValue: s(982000), previousValue: s(945000), variance: '+3.9%', isCurrency: true },
        { metric: 'Net Profit', periodValue: s(863000), previousValue: s(745000), variance: '+15.8%', isCurrency: true },
        { metric: 'Operating Cash Flow', periodValue: s(920000), previousValue: s(788000), variance: '+16.8%', isCurrency: true },
      ];
    case 'Sales':
      return [
        { metric: 'Active Pipeline Value', periodValue: s(2255000), previousValue: s(1840000), variance: '+22.6%', isCurrency: true },
        { metric: 'Weighted Revenue Forecast', periodValue: s(1375000), previousValue: s(1120000), variance: '+22.8%', isCurrency: true },
        { metric: 'Closed Won Deals', periodValue: s(390000), previousValue: s(310000), variance: '+25.8%', isCurrency: true },
        { metric: 'Lead-to-Win Conversion Rate', periodValue: '25.0%', previousValue: '21.4%', variance: '+3.6 pts' },
      ];
    case 'Clients':
      return [
        { metric: 'Avg Client Lifetime Value (LTV)', periodValue: 1840000, previousValue: 1620000, variance: '+13.6%', isCurrency: true },
        { metric: 'Net Revenue Retention', periodValue: '108.4%', previousValue: '104.2%', variance: '+4.2 pts' },
        { metric: 'Avg Client Profitability', periodValue: '51.8%', previousValue: '48.1%', variance: '+3.7 pts' },
        { metric: 'Active Retainer Pool', periodValue: 945000, previousValue: 810000, variance: '+16.7%', isCurrency: true },
      ];
    case 'Operations':
      return [
        { metric: 'Avg Project Margin', periodValue: '44.2%', previousValue: '41.5%', variance: '+2.7 pts' },
        { metric: 'Team Resource Utilisation', periodValue: '76.4%', previousValue: '72.0%', variance: '+4.4 pts' },
        { metric: 'Billable Hours Logged', periodValue: `${Math.round(248 * scale)}h`, previousValue: `${Math.round(224 * scale)}h`, variance: '+10.7%' },
        { metric: 'On-Time Milestone Rate', periodValue: '88.0%', previousValue: '84.5%', variance: '+3.5 pts' },
      ];
    case 'Expenses':
      return [
        { metric: 'Total Spend', periodValue: s(752900), previousValue: s(721000), variance: '+4.4%', isCurrency: true },
        { metric: 'Fixed Costs', periodValue: s(592000), previousValue: s(585000), variance: '+1.2%', isCurrency: true },
        { metric: 'Variable Costs', periodValue: s(160900), previousValue: s(136000), variance: '+18.3%', isCurrency: true },
        { metric: 'Budget Variance (Under)', periodValue: s(100100), previousValue: s(82000), variance: 'Favourable', isCurrency: true },
      ];
    case 'Partners':
      return [
        { metric: 'Distributable Profit Entitlements', periodValue: s(1480000), previousValue: s(1260000), variance: '+17.5%', isCurrency: true },
        { metric: 'Total Withdrawals', periodValue: s(1050000), previousValue: s(920000), variance: '+14.1%', isCurrency: true },
        { metric: 'Pending Settlements', periodValue: 430000, previousValue: 340000, variance: '+26.5%', isCurrency: true },
        { metric: 'Working Capital Reserve', periodValue: 640000, previousValue: 550000, variance: '+16.4%', isCurrency: true },
      ];
  }
}

export const ReportsView: React.FC = () => {
  const [category, setCategory] = useState<ReportCategory>('Financial');
  const [presetId, setPresetId] = useState<'30d' | '90d' | 'q3' | 'ytd'>('30d');
  const [notice, setNotice] = useState<string | null>(null);

  const preset = DATE_PRESETS.find((p) => p.id === presetId) || DATE_PRESETS[0];
  const rows = useMemo(() => buildRows(category, preset.scale), [category, preset.scale]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((c) => (c === msg ? null : c)), 3000);
  };

  const triggerDownload = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const header = ['Metric', `Current (${preset.label})`, 'Previous Period', 'Variance'].join(',');
    const body = rows
      .map((r) => [
        `"${r.metric}"`,
        typeof r.periodValue === 'number' ? r.periodValue : `"${r.periodValue}"`,
        typeof r.previousValue === 'number' ? r.previousValue : `"${r.previousValue}"`,
        `"${r.variance}"`,
      ].join(','))
      .join('\n');
    triggerDownload(`reditus-${category.toLowerCase()}-${preset.id}.csv`, `${header}\n${body}`, 'text/csv;charset=utf-8;');
    showNotice(`Exported ${category} report as CSV.`);
  };

  const handleExportExcel = () => {
    const tableRows = rows
      .map(
        (r) =>
          `<tr><td>${r.metric}</td><td>${r.periodValue}</td><td>${r.previousValue}</td><td>${r.variance}</td></tr>`
      )
      .join('');
    const html = `<html><head><meta charset="utf-8" /></head><body><table><thead><tr><th>Metric</th><th>Current (${preset.label})</th><th>Previous Period</th><th>Variance</th></tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    triggerDownload(`reditus-${category.toLowerCase()}-${preset.id}.xls`, html, 'application/vnd.ms-excel');
    showNotice(`Exported ${category} report as Excel (.xls).`);
  };

  const handleExportPdf = () => {
    window.print();
    showNotice('Opened print dialog to save report as PDF.');
  };

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <div role="status" className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0F766E] text-white text-[13px] font-medium shadow-md print:hidden">
          <CheckCircle2 className="w-4 h-4" />
          {notice}
        </div>
      )}

      {/* Report Category Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 print:hidden">
        {CATEGORIES.map((cat) => {
          const active = cat === category;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`text-left rounded-[20px] p-4 transition-all cursor-pointer border ${
                active
                  ? 'bg-[#0F766E] text-white border-[#0F766E] shadow-md'
                  : 'glass-surface text-[#111e22] dark:text-white border-white/40 dark:border-white/10 hover:border-[#0F766E]/45'
              }`}
            >
              <div className="text-[15px] font-semibold">{cat}</div>
              <div className={`text-[12px] mt-1 ${active ? 'text-white/85' : 'text-[#5e7379] dark:text-[#9cb2b7]'}`}>
                {REPORT_DESCRIPTIONS[cat]}
              </div>
            </button>
          );
        })}
      </div>

      {/* Report Output Sheet */}
      <section className="glass-surface rounded-[24px] p-5 lg:p-6 flex flex-col gap-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
          <div>
            <h2 className="text-[20px] font-semibold text-[#111e22] dark:text-white">
              {category} Report
            </h2>
            <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
              {REPORT_DESCRIPTIONS[category]} · {preset.label}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <div className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white/80 dark:bg-white/10 border border-black/[0.08] dark:border-white/15">
              <Calendar className="w-3.5 h-3.5 text-[#0F766E]" />
              <select
                value={presetId}
                aria-label="Report date filter"
                onChange={(e) => setPresetId(e.target.value as typeof presetId)}
                className="bg-transparent text-[12.5px] font-medium text-[#111e22] dark:text-white focus:outline-none"
              >
                {DATE_PRESETS.map((p) => (
                  <option key={p.id} value={p.id} className="bg-white text-[#171B1E] dark:bg-[#1a2428] dark:text-white">
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-black/[0.05] dark:bg-white/10 hover:bg-black/[0.09] text-[12.5px] font-semibold text-[#111e22] dark:text-white cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2] text-[12.5px] font-semibold cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Excel
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#0F766E] hover:bg-[#0c605a] text-white text-[12.5px] font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              PDF
            </button>
          </div>
        </div>

        <div className="glass-subcard rounded-[20px] p-5 overflow-x-auto reditus-scroll">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] text-[#60757b]">
                <th className="pb-3 font-medium">Metric</th>
                <th className="pb-3 font-medium text-right">Current ({preset.label})</th>
                <th className="pb-3 font-medium text-right">Previous Period</th>
                <th className="pb-3 font-medium text-right">Variance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13.5px]">
              {rows.map((r) => (
                <tr key={r.metric}>
                  <td className="py-3.5 font-semibold text-[#111e22] dark:text-white">{r.metric}</td>
                  <td className="py-3.5 text-right tabular-nums font-semibold text-[#0F766E] dark:text-[#7ccfd5]">
                    {r.isCurrency && typeof r.periodValue === 'number'
                      ? formatCurrency(r.periodValue, 0)
                      : r.periodValue}
                  </td>
                  <td className="py-3.5 text-right tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                    {r.isCurrency && typeof r.previousValue === 'number'
                      ? formatCurrency(r.previousValue, 0)
                      : r.previousValue}
                  </td>
                  <td className="py-3.5 text-right">
                    <span className="px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]">
                      {r.variance}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
