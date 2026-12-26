export type AccountType = 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';

export interface ChartAccount {
  code: string;
  name: string;
  type: AccountType;
  normalBalance: 'Debit' | 'Credit';
  openingBalance: number;
  description: string;
}

export interface JournalLine {
  accountCode: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  id: string;
  ref: string;
  date: string;
  description: string;
  periodId: string;
  postedBy: string;
  lines: JournalLine[];
}

export interface ReconciliationItem {
  id: string;
  date: string;
  description: string;
  bankAmount: number;
  bookAmount: number;
  accountCode: string;
  matched: boolean;
  ref: string;
}

export interface TaxLiability {
  id: string;
  taxType: string;
  period: string;
  accrued: number;
  credit: number;
  dueDate: string;
  status: 'Open' | 'Filed' | 'Due Soon';
}

export interface FinancialPeriod {
  id: string;
  label: string;
  range: string;
  status: 'Open' | 'Closed';
  closedBy?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  detail: string;
  category: 'Journal' | 'Reconciliation' | 'Period' | 'Tax';
}

export const INITIAL_CHART_OF_ACCOUNTS: ChartAccount[] = [
  // Assets
  { code: '1010', name: 'Operating Current ••4821', type: 'Asset', normalBalance: 'Debit', openingBalance: 1850000, description: 'Primary business current account' },
  { code: '1020', name: 'Payroll & Ops Account ••9014', type: 'Asset', normalBalance: 'Debit', openingBalance: 720000, description: 'Vendor & payroll disbursement account' },
  { code: '1030', name: 'Reserve Vault ••1102', type: 'Asset', normalBalance: 'Debit', openingBalance: 1120000, description: 'Liquid reserve and tax buffer' },
  { code: '1200', name: 'Accounts Receivable', type: 'Asset', normalBalance: 'Debit', openingBalance: 410000, description: 'Outstanding client invoices' },
  { code: '1500', name: 'Equipment & Software Assets', type: 'Asset', normalBalance: 'Debit', openingBalance: 480000, description: 'Capitalized workstations & IP' },

  // Liabilities
  { code: '2010', name: 'Accounts Payable', type: 'Liability', normalBalance: 'Credit', openingBalance: 190000, description: 'Unpaid vendor & contractor bills' },
  { code: '2200', name: 'GST & Tax Payable', type: 'Liability', normalBalance: 'Credit', openingBalance: 145000, description: 'Net GST and advance tax obligations' },
  { code: '2300', name: 'Accrued Payroll', type: 'Liability', normalBalance: 'Credit', openingBalance: 95000, description: 'Accrued bonuses & statutory dues' },

  // Equity
  { code: '3010', name: 'Partner Capital', type: 'Equity', normalBalance: 'Credit', openingBalance: 3200000, description: 'Contributed equity across 3 partners' },
  { code: '3100', name: 'Retained Earnings', type: 'Equity', normalBalance: 'Credit', openingBalance: 950000, description: 'Cumulative undistributed profit' },

  // Revenue
  { code: '4010', name: 'AI Automation Retainers', type: 'Revenue', normalBalance: 'Credit', openingBalance: 0, description: 'Recurring AI agent & workflow automation retainers' },
  { code: '4020', name: 'Product & SaaS MRR', type: 'Revenue', normalBalance: 'Credit', openingBalance: 0, description: 'Platform licenses & copilot subscriptions' },
  { code: '4030', name: 'Custom Software Builds', type: 'Revenue', normalBalance: 'Credit', openingBalance: 0, description: 'Full-stack engineering & API integrations' },

  // Expenses
  { code: '5010', name: 'Engineering Payroll', type: 'Expense', normalBalance: 'Debit', openingBalance: 0, description: 'Software & ML engineer salaries and contractors' },
  { code: '5020', name: 'Cloud & LLM APIs', type: 'Expense', normalBalance: 'Debit', openingBalance: 0, description: 'AWS, GPU inference, OpenAI, Anthropic & vector DBs' },
  { code: '5030', name: 'DevTools, Office & Legal', type: 'Expense', normalBalance: 'Debit', openingBalance: 0, description: 'Workspace, GitHub/Cursor/Linear, and IP legal' },
  { code: '5040', name: 'Tax & Regulatory Expense', type: 'Expense', normalBalance: 'Debit', openingBalance: 0, description: 'Corporate tax and GST provisions' },
];

// Balanced double-entry opening: Assets = 1,850,000+720,000+1,120,000+410,000+480,000 = 4,580,000
// Liabilities + Equity = (190,000+145,000+95,000) + (3,200,000+950,000) = 430,000 + 4,150,000 = 4,580,000!
export const INITIAL_JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: 'je-1',
    ref: 'JE-2026-041',
    date: '2026-12-22',
    description: 'Razorpay subscription settlement batch (Product MRR)',
    periodId: 'q3-fy26',
    postedBy: 'Rahul Balaskandan',
    lines: [
      { accountCode: '1010', debit: 516600, credit: 0 },
      { accountCode: '4020', debit: 0, credit: 516600 },
    ],
  },
  {
    id: 'je-2',
    ref: 'JE-2026-042',
    date: '2026-12-20',
    description: 'Kestrel Dynamics & Veridian quarterly retainers billed',
    periodId: 'q3-fy26',
    postedBy: 'Ananya Rao',
    lines: [
      { accountCode: '1010', debit: 620000, credit: 0 },
      { accountCode: '1200', debit: 191800, credit: 0 },
      { accountCode: '4010', debit: 0, credit: 811800 },
    ],
  },
  {
    id: 'je-3',
    ref: 'JE-2026-043',
    date: '2026-12-18',
    description: 'Annual licensing & implementation services recognized',
    periodId: 'q3-fy26',
    postedBy: 'Rahul Balaskandan',
    lines: [
      { accountCode: '1010', debit: 476400, credit: 0 },
      { accountCode: '1200', debit: 40200, credit: 0 },
      { accountCode: '4030', debit: 0, credit: 516600 },
    ],
  },
  {
    id: 'je-4',
    ref: 'JE-2026-044',
    date: '2026-12-15',
    description: 'Monthly engineering & ops payroll disbursement',
    periodId: 'q3-fy26',
    postedBy: 'Ananya Rao',
    lines: [
      { accountCode: '5010', debit: 485000, credit: 0 },
      { accountCode: '1020', debit: 0, credit: 485000 },
    ],
  },
  {
    id: 'je-5',
    ref: 'JE-2026-045',
    date: '2026-12-14',
    description: 'AWS India cloud infrastructure invoice accrued',
    periodId: 'q3-fy26',
    postedBy: 'Rahul Balaskandan',
    lines: [
      { accountCode: '5020', debit: 142500, credit: 0 },
      { accountCode: '2010', debit: 0, credit: 142500 },
    ],
  },
  {
    id: 'je-6',
    ref: 'JE-2026-046',
    date: '2026-12-11',
    description: 'Studio lease, Figma/Linear suite, and legal retainer',
    periodId: 'q3-fy26',
    postedBy: 'Ananya Rao',
    lines: [
      { accountCode: '5030', debit: 158500, credit: 0 },
      { accountCode: '1010', debit: 0, credit: 158500 },
    ],
  },
  {
    id: 'je-7',
    ref: 'JE-2026-047',
    date: '2026-12-08',
    description: 'Q3 GST & advance tax provision',
    periodId: 'q3-fy26',
    postedBy: 'Vikram Menon',
    lines: [
      { accountCode: '5040', debit: 196000, credit: 0 },
      { accountCode: '2200', debit: 0, credit: 196000 },
    ],
  },
  {
    id: 'je-8',
    ref: 'JE-2026-048',
    date: '2026-12-05',
    description: 'Internal transfer from Operating to Reserve Vault',
    periodId: 'q3-fy26',
    postedBy: 'Rahul Balaskandan',
    lines: [
      { accountCode: '1030', debit: 120000, credit: 0 },
      { accountCode: '1010', debit: 0, credit: 120000 },
    ],
  },
];

export const INITIAL_RECONCILIATION: ReconciliationItem[] = [
  {
    id: 'rec-1',
    date: '2026-12-22',
    description: 'Razorpay Batch Settlement #RZ-9981',
    bankAmount: 516600,
    bookAmount: 516600,
    accountCode: '1010',
    matched: true,
    ref: 'JE-2026-041',
  },
  {
    id: 'rec-2',
    date: '2026-12-20',
    description: 'Kestrel Dynamics Wire Transfer',
    bankAmount: 620000,
    bookAmount: 620000,
    accountCode: '1010',
    matched: true,
    ref: 'JE-2026-042',
  },
  {
    id: 'rec-3',
    date: '2026-12-18',
    description: 'Veridian Annual License Receipt',
    bankAmount: 476400,
    bookAmount: 476400,
    accountCode: '1010',
    matched: true,
    ref: 'JE-2026-043',
  },
  {
    id: 'rec-4',
    date: '2026-12-15',
    description: 'Payroll Batch NEFT #PR-12',
    bankAmount: -485000,
    bookAmount: -485000,
    accountCode: '1020',
    matched: true,
    ref: 'JE-2026-044',
  },
  {
    id: 'rec-5',
    date: '2026-12-14',
    description: 'AWS India Auto-Debit Hold',
    bankAmount: -142500,
    bookAmount: -142500,
    accountCode: '1020',
    matched: false,
    ref: 'JE-2026-045',
  },
  {
    id: 'rec-6',
    date: '2026-12-11',
    description: 'Workspace, DevTools & Legal Settlement',
    bankAmount: -158500,
    bookAmount: -158500,
    accountCode: '1010',
    matched: false,
    ref: 'JE-2026-046',
  },
  {
    id: 'rec-7',
    date: '2026-12-05',
    description: 'Treasury Reserve Sweep',
    bankAmount: -120000,
    bookAmount: -120000,
    accountCode: '1010',
    matched: true,
    ref: 'JE-2026-048',
  },
];

export const INITIAL_TAX_LIABILITIES: TaxLiability[] = [
  { id: 'tax-1', taxType: 'GST Output (18%)', period: 'Dec 2026', accrued: 238000, credit: 62000, dueDate: '2027-01-20', status: 'Due Soon' },
  { id: 'tax-2', taxType: 'TDS — Contractor (194J)', period: 'Dec 2026', accrued: 48500, credit: 0, dueDate: '2027-01-07', status: 'Open' },
  { id: 'tax-3', taxType: 'Advance Tax — Q3', period: 'Q3 FY26', accrued: 116500, credit: 0, dueDate: '2026-12-31', status: 'Due Soon' },
  { id: 'tax-4', taxType: 'GST Return (GSTR-3B)', period: 'Nov 2026', accrued: 184000, credit: 54000, dueDate: '2026-12-20', status: 'Filed' },
];

export const INITIAL_PERIODS: FinancialPeriod[] = [
  { id: 'q1-fy26', label: 'Q1 FY26', range: 'Apr – Jun 2026', status: 'Closed', closedBy: 'Rahul Balaskandan' },
  { id: 'q2-fy26', label: 'Q2 FY26', range: 'Jul – Sep 2026', status: 'Closed', closedBy: 'Ananya Rao' },
  { id: 'q3-fy26', label: 'Q3 FY26', range: 'Oct – Dec 2026', status: 'Open' },
  { id: 'q4-fy26', label: 'Q4 FY26', range: 'Jan – Mar 2027', status: 'Open' },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-1',
    timestamp: '2026-12-22 14:28',
    actor: 'Rahul Balaskandan',
    action: 'Posted journal entry',
    target: 'JE-2026-041',
    detail: 'Balanced debit/credit ₹5,16,600 for Razorpay batch settlement.',
    category: 'Journal',
  },
  {
    id: 'aud-2',
    timestamp: '2026-12-20 17:44',
    actor: 'Ananya Rao',
    action: 'Reconciled bank feed',
    target: 'Operating ••4821',
    detail: 'Matched Kestrel Dynamics wire transfer ₹6,20,000.',
    category: 'Reconciliation',
  },
  {
    id: 'aud-3',
    timestamp: '2026-12-12 10:15',
    actor: 'Vikram Menon',
    action: 'Filed tax return',
    target: 'GSTR-3B · Nov 2026',
    detail: 'Net payable ₹1,30,000 remitted after ₹54,000 input credit.',
    category: 'Tax',
  },
  {
    id: 'aud-4',
    timestamp: '2026-10-04 18:02',
    actor: 'Ananya Rao',
    action: 'Closed financial period',
    target: 'Q2 FY26',
    detail: 'Period locked after trial balance reconciliation (zero variance).',
    category: 'Period',
  },
];

export const AR_AGING = [
  { bucket: 'Current', amount: 342000, count: 3, color: '#1d6e75' },
  { bucket: '1–30 days', amount: 182000, count: 1, color: '#6cb8bc' },
  { bucket: '31–60 days', amount: 118000, count: 1, color: '#F6B95E' },
  { bucket: '60+ days', amount: 0, count: 0, color: '#B45309' },
];

export const AP_AGING = [
  { bucket: 'Current', amount: 190000, count: 2, color: '#1d6e75' },
  { bucket: '1–30 days', amount: 142500, count: 1, color: '#F6B95E' },
  { bucket: '31–60 days', amount: 0, count: 0, color: '#B45309' },
  { bucket: '60+ days', amount: 0, count: 0, color: '#B45309' },
];

export function computeAccountBalances(
  accounts: ChartAccount[],
  entries: JournalEntry[]
): Record<string, { debitTotal: number; creditTotal: number; balance: number }> {
  const map: Record<string, { debitTotal: number; creditTotal: number; balance: number }> = {};
  for (const acc of accounts) {
    map[acc.code] = {
      debitTotal: acc.normalBalance === 'Debit' ? acc.openingBalance : 0,
      creditTotal: acc.normalBalance === 'Credit' ? acc.openingBalance : 0,
      balance: acc.openingBalance,
    };
  }
  for (const je of entries) {
    for (const line of je.lines) {
      const target = map[line.accountCode];
      if (!target) continue;
      target.debitTotal += line.debit;
      target.creditTotal += line.credit;
    }
  }
  for (const acc of accounts) {
    const t = map[acc.code];
    t.balance =
      acc.normalBalance === 'Debit'
        ? t.debitTotal - t.creditTotal
        : t.creditTotal - t.debitTotal;
  }
  return map;
}
