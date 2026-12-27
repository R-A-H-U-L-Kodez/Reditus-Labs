export type ExpenseCostType = 'Fixed' | 'Variable';
export type ExpenseApprovalStatus = 'Approved' | 'Pending' | 'Rejected';

export interface ExpenseRecord {
  id: string;
  date: string;
  vendor: string;
  category: string;
  department: 'Engineering' | 'Operations' | 'Sales & Marketing' | 'Admin & HR' | 'Infrastructure';
  costType: ExpenseCostType;
  amount: number;
  recurring: boolean;
  reimbursement?: boolean;
  entryType?: 'expense' | 'reimbursement' | 'draw' | 'cloud';
  employee?: string;
  client?: string;
  receiptName?: string;
  receiptUrl?: string;
  status: ExpenseApprovalStatus;
  note: string;
}

export interface ExpenseVendor {
  id: string;
  name: string;
  category: string;
  contactEmail: string;
  gstin: string;
  totalSpentYtd: number;
  status: 'Active' | 'Paused';
}

export interface DeptBudget {
  department: ExpenseRecord['department'];
  budget: number;
  actual: number;
}

export const INITIAL_EXPENSES: ExpenseRecord[] = [
  {
    id: 'exp-1',
    date: '2026-12-23',
    vendor: 'AWS India Pvt Ltd',
    category: 'Cloud Hosting',
    department: 'Infrastructure',
    costType: 'Variable',
    amount: 84200,
    recurring: true,
    receiptName: 'AWS-Dec-2026.pdf',
    status: 'Approved',
    note: 'Production EKS cluster, GPU inference & S3 vector backups',
  },
  {
    id: 'exp-2',
    date: '2026-12-21',
    vendor: 'WeWork Bengaluru',
    category: 'Office Lease',
    department: 'Operations',
    costType: 'Fixed',
    amount: 92000,
    recurring: true,
    receiptName: 'WeWork-Inv-8841.pdf',
    status: 'Approved',
    note: 'Monthly 18-desk suite rental',
  },
  {
    id: 'exp-3',
    date: '2026-12-20',
    vendor: 'John Jusvin',
    category: 'Client Travel',
    department: 'Sales & Marketing',
    costType: 'Variable',
    amount: 16800,
    recurring: false,
    reimbursement: true,
    employee: 'John Jusvin',
    receiptName: 'Flight-BLR-BOM.jpg',
    status: 'Pending',
    note: 'On-site kickoff workshop with Kestrel Dynamics',
  },
  {
    id: 'exp-4',
    date: '2026-12-18',
    vendor: 'LinkedIn Ads',
    category: 'Paid Acquisition',
    department: 'Sales & Marketing',
    costType: 'Variable',
    amount: 48500,
    recurring: true,
    receiptName: 'LI-Ads-Dec26.pdf',
    status: 'Approved',
    note: 'B2B founder lead-gen campaign',
  },
  {
    id: 'exp-5',
    date: '2026-12-15',
    vendor: 'Reditus Team Payroll',
    category: 'Salaries & Retainers',
    department: 'Engineering',
    costType: 'Fixed',
    amount: 465000,
    recurring: true,
    receiptName: 'Payroll-MidDec.pdf',
    status: 'Approved',
    note: 'Core full-stack & AI automation engineering payroll',
  },
  {
    id: 'exp-6',
    date: '2026-12-14',
    vendor: 'Ronnie A Jeffrey',
    category: 'Team Offsite & Meals',
    department: 'Admin & HR',
    costType: 'Variable',
    amount: 11400,
    recurring: false,
    reimbursement: true,
    employee: 'Ronnie A Jeffrey',
    receiptName: 'Cafe-Receipt-04.png',
    status: 'Pending',
    note: 'Sprint retrospective dinner',
  },
  {
    id: 'exp-7',
    date: '2026-12-12',
    vendor: 'LexCorp Advisors',
    category: 'Legal & Compliance',
    department: 'Admin & HR',
    costType: 'Fixed',
    amount: 35000,
    recurring: true,
    receiptName: 'Lex-Retainer-12.pdf',
    status: 'Approved',
    note: 'Client IP ownership, AI MSA & GST advisory',
  },
  {
    id: 'exp-8',
    date: '2026-12-10',
    vendor: 'Ashwath',
    category: 'Hardware & Peripherals',
    department: 'Engineering',
    costType: 'Variable',
    amount: 22900,
    recurring: false,
    reimbursement: true,
    employee: 'Ashwath',
    receiptName: 'Monitor-TaxInv.pdf',
    status: 'Rejected',
    note: 'Duplicate claim — monitor already issued by ops',
  },
];

export const INITIAL_VENDORS: ExpenseVendor[] = [
  { id: 'v1', name: 'AWS India Pvt Ltd', category: 'Cloud Hosting', contactEmail: 'billing@aws.amazon.com', gstin: '27AAACA8932R1Z3', totalSpentYtd: 912000, status: 'Active' },
  { id: 'v2', name: 'WeWork Bengaluru', category: 'Office Lease', contactEmail: 'ar-in@wework.com', gstin: '29AABCW4410K1Z7', totalSpentYtd: 1104000, status: 'Active' },
  { id: 'v3', name: 'LinkedIn Ads', category: 'Paid Acquisition', contactEmail: 'invoices@linkedin.com', gstin: '29AAACL1102M1Z2', totalSpentYtd: 428000, status: 'Active' },
  { id: 'v4', name: 'LexCorp Advisors', category: 'Legal & Compliance', contactEmail: 'accounts@lexcorp.in', gstin: '29AAEFL7741D1Z9', totalSpentYtd: 420000, status: 'Active' },
  { id: 'v5', name: 'Figma Inc.', category: 'Design Software', contactEmail: 'billing@figma.com', gstin: '—', totalSpentYtd: 144000, status: 'Paused' },
];

export const DEPT_BUDGETS: DeptBudget[] = [
  { department: 'Engineering', budget: 520000, actual: 465000 },
  { department: 'Operations', budget: 115000, actual: 92000 },
  { department: 'Infrastructure', budget: 78000, actual: 84200 },
  { department: 'Sales & Marketing', budget: 85000, actual: 65300 },
  { department: 'Admin & HR', budget: 55000, actual: 46400 },
];

export const EXPENSE_STATUS_STYLES: Record<ExpenseApprovalStatus, string> = {
  Approved: 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]',
  Pending: 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]',
  Rejected: 'bg-[#FEF2F0] text-[#B83B28] border border-[#F3CBC1] dark:bg-[rgba(200,62,43,0.22)] dark:text-[#F88373] dark:border-[#C83E2B]/30',
};
