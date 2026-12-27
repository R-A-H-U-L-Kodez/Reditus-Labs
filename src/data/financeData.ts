export type NavTab =
  | 'Dashboard'
  | 'Forecast'
  | 'Invoices'
  | 'Sales'
  | 'Clients'
  | 'Expenses'
  | 'Infra'
  | 'Partners'
  | 'Documents'
  | 'Projects'
  | 'Settings'
  | 'Analytics';

export type AccountKey = 'operating' | 'payroll' | 'reserve';
export type TrendPeriod = '6 Months' | 'Monthly' | 'Quarterly' | 'Yearly';

export const ACCOUNT_LABELS: Record<AccountKey, string> = {
  operating: 'Operating Current ••4821',
  payroll: 'Payroll & Ops ••9014',
  reserve: 'Reserve Vault ••1102',
};

export interface TransactionItem {
  id: string;
  merchant: string;
  time: string;
  dateGroup: 'Today' | 'Yesterday' | 'Earlier this week';
  amount: number; // negative for expense, positive for revenue
  status: 'Success' | 'Incomplete' | 'Pending';
  category: 'Retainers' | 'Product' | 'Cloud & Infra' | 'Payroll' | 'Operations' | 'Transfer';
  cardId: AccountKey;
  logoType: 'client' | 'transfer' | 'cloud' | 'payroll' | 'vendor' | 'software' | 'tax' | 'office';
  note: string;
}

export interface TrendPoint {
  label: string;
  value: number; // in INR
  tooltipLabel: string;
}

export interface BreakdownSlice {
  id: string;
  category: string;
  percent: number;
  amount: number;
  gradientClass: string;
  textColor: string;
  badgeTextColor: string;
}

export interface InvoiceItem {
  id: string;
  number: string;
  client: string;
  amount: number;
  dueLabel: string;
  status: 'Overdue' | 'Due Soon' | 'Scheduled';
}

export interface PaymentReminder {
  id: string;
  vendor: string;
  amount: number;
  dueLabel: string;
  category: string;
  paid: boolean;
}

export interface PipelineStage {
  id: string;
  stage: string;
  deals: number;
  value: number;
  sharePct: number;
  color: string;
}

export interface PartnerShare {
  id: string;
  name: string;
  role: string;
  equityPct: number;
  initials: string;
  status: 'Scheduled' | 'Cleared';
}

export interface InsightItem {
  id: string;
  message: string;
  actionLabel: string;
  targetTab: NavTab;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
}

// Default 6-month trend matching the user's Jul — Sep — Dec Cash flow trend screenshot
export const TREND_DATASETS: Record<TrendPeriod, TrendPoint[]> = {
  '6 Months': [
    { label: 'Jul', value: 420000, tooltipLabel: '₹4.20L' },
    { label: 'Aug', value: 980000, tooltipLabel: '₹9.80L' },
    { label: 'Sep', value: 1460000, tooltipLabel: '₹14.60L' },
    { label: 'Oct', value: 540000, tooltipLabel: '₹5.40L' },
    { label: 'Nov', value: 1680000, tooltipLabel: '₹16.80L' },
    { label: 'Dec', value: 1420000, tooltipLabel: '₹14.20L' },
  ],
  Monthly: [
    { label: 'Jan', value: 620000, tooltipLabel: '₹6.20L' },
    { label: 'Feb', value: 890000, tooltipLabel: '₹8.90L' },
    { label: 'Mar', value: 740000, tooltipLabel: '₹7.40L' },
    { label: 'Apr', value: 1080000, tooltipLabel: '₹10.80L' },
    { label: 'May', value: 1240000, tooltipLabel: '₹12.40L' },
    { label: 'Jun', value: 1120000, tooltipLabel: '₹11.20L' },
    { label: 'Jul', value: 860000, tooltipLabel: '₹8.60L' },
    { label: 'Aug', value: 1310000, tooltipLabel: '₹13.10L' },
    { label: 'Sep', value: 1460000, tooltipLabel: '₹14.60L' },
    { label: 'Oct', value: 960000, tooltipLabel: '₹9.60L' },
    { label: 'Nov', value: 1680000, tooltipLabel: '₹16.80L' },
    { label: 'Dec', value: 1845000, tooltipLabel: '₹18.45L' },
  ],
  Quarterly: [
    { label: 'Q1', value: 2250000, tooltipLabel: '₹22.50L' },
    { label: 'Q2', value: 3440000, tooltipLabel: '₹34.40L' },
    { label: 'Q3', value: 3630000, tooltipLabel: '₹36.30L' },
    { label: 'Q4', value: 4485000, tooltipLabel: '₹44.85L' },
  ],
  Yearly: [
    { label: '2022', value: 6400000, tooltipLabel: '₹64.0L' },
    { label: '2023', value: 9800000, tooltipLabel: '₹98.0L' },
    { label: '2024', value: 13400000, tooltipLabel: '₹1.34Cr' },
    { label: '2025', value: 17900000, tooltipLabel: '₹1.79Cr' },
    { label: '2026', value: 22140000, tooltipLabel: '₹2.21Cr' },
  ],
};

export const INITIAL_TRANSACTIONS: TransactionItem[] = [
  {
    id: 'tx-1',
    merchant: 'Razorpay SaaS Settlement',
    time: '2:24 PM',
    dateGroup: 'Today',
    amount: 485000,
    status: 'Success',
    category: 'Product',
    cardId: 'operating',
    logoType: 'transfer',
    note: 'Batch settlement for 18 enterprise AI automation subscriptions.',
  },
  {
    id: 'tx-2',
    merchant: 'AWS India & OpenAI API',
    time: '11:18 AM',
    dateGroup: 'Today',
    amount: -142500,
    status: 'Pending',
    category: 'Cloud & Infra',
    cardId: 'payroll',
    logoType: 'cloud',
    note: 'Production Kubernetes, GPU inference & LLM token billing awaiting reconciliation.',
  },
  {
    id: 'tx-3',
    merchant: 'Kestrel Dynamics Retainer',
    time: '5:40 PM',
    dateGroup: 'Yesterday',
    amount: 620000,
    status: 'Success',
    category: 'Retainers',
    cardId: 'operating',
    logoType: 'client',
    note: 'Multi-agent workflow automation delivery milestone payment.',
  },
  {
    id: 'tx-4',
    merchant: 'Engineering Payroll',
    time: '10:00 AM',
    dateGroup: 'Yesterday',
    amount: -485000,
    status: 'Success',
    category: 'Payroll',
    cardId: 'payroll',
    logoType: 'payroll',
    note: 'Scheduled monthly software & AI engineering compensation.',
  },
  {
    id: 'tx-5',
    merchant: 'Veridian Systems',
    time: '4:15 PM',
    dateGroup: 'Earlier this week',
    amount: 340000,
    status: 'Success',
    category: 'Retainers',
    cardId: 'operating',
    logoType: 'client',
    note: 'Annual licensing & dedicated engineering pod renewal.',
  },
  {
    id: 'tx-6',
    merchant: 'GitHub, Cursor & Linear',
    time: '1:05 PM',
    dateGroup: 'Earlier this week',
    amount: -68500,
    status: 'Success',
    category: 'Operations',
    cardId: 'payroll',
    logoType: 'software',
    note: 'Quarterly engineering & AI coding tool seat renewal.',
  },
  {
    id: 'tx-7',
    merchant: 'GST Advance Tax',
    time: '9:30 AM',
    dateGroup: 'Earlier this week',
    amount: -196000,
    status: 'Incomplete',
    category: 'Operations',
    cardId: 'reserve',
    logoType: 'tax',
    note: 'Challan generated — pending final treasury sign-off.',
  },
  {
    id: 'tx-8',
    merchant: 'WeWork Bengaluru Hub',
    time: '8:10 AM',
    dateGroup: 'Earlier this week',
    amount: -90000,
    status: 'Success',
    category: 'Operations',
    cardId: 'operating',
    logoType: 'office',
    note: 'Monthly engineering workspace and fiber internet lease.',
  },
];

export const REVENUE_BREAKDOWN: BreakdownSlice[] = [
  {
    id: 'retainers',
    category: 'AI Automation',
    percent: 44,
    amount: 811800,
    gradientClass: 'from-[#1e747c] via-[#2b7f86] to-[#1a5d66]',
    textColor: 'text-white',
    badgeTextColor: 'text-white',
  },
  {
    id: 'product',
    category: 'Custom Software',
    percent: 28,
    amount: 516600,
    gradientClass: 'from-[#a6dada] via-[#83c5c8] to-[#63adb1]',
    textColor: 'text-[#153136]',
    badgeTextColor: 'text-[#153136]',
  },
  {
    id: 'services',
    category: 'Dev Retainers',
    percent: 18,
    amount: 332100,
    gradientClass: 'from-[#fbd0c5] via-[#f6aba0] to-[#f19688]',
    textColor: 'text-[#3b201c]',
    badgeTextColor: 'text-[#3b201c]',
  },
  {
    id: 'licensing',
    category: 'API & Licensing',
    percent: 10,
    amount: 184500,
    gradientClass: 'from-[#fde3cd] via-[#f8c6a1] to-[#f4b689]',
    textColor: 'text-[#422a19]',
    badgeTextColor: 'text-[#422a19]',
  },
];

export const EXPENSE_BREAKDOWN: BreakdownSlice[] = [
  {
    id: 'payroll',
    category: 'Engineering',
    percent: 49,
    amount: 485000,
    gradientClass: 'from-[#1e747c] via-[#2b7f86] to-[#1a5d66]',
    textColor: 'text-white',
    badgeTextColor: 'text-white',
  },
  {
    id: 'tax',
    category: 'Tax & Legal',
    percent: 20,
    amount: 196000,
    gradientClass: 'from-[#a6dada] via-[#83c5c8] to-[#63adb1]',
    textColor: 'text-[#153136]',
    badgeTextColor: 'text-[#153136]',
  },
  {
    id: 'cloud',
    category: 'Cloud & AI APIs',
    percent: 15,
    amount: 142500,
    gradientClass: 'from-[#fbd0c5] via-[#f6aba0] to-[#f19688]',
    textColor: 'text-[#3b201c]',
    badgeTextColor: 'text-[#3b201c]',
  },
  {
    id: 'ops',
    category: 'DevTools & Ops',
    percent: 16,
    amount: 158500,
    gradientClass: 'from-[#fde3cd] via-[#f8c6a1] to-[#f4b689]',
    textColor: 'text-[#422a19]',
    badgeTextColor: 'text-[#422a19]',
  },
];

export const PROFIT_ALLOCATION = [
  { id: 'distributable', label: 'Founders (4 × 25%)', pct: 60, color: '#0F766E' },
  { id: 'company', label: 'Company Retained', pct: 40, color: '#2A9D8F' },
];

export const OUTSTANDING_INVOICES: InvoiceItem[] = [
  {
    id: 'inv-1',
    number: 'INV-2041',
    client: 'Northstar Logistics',
    amount: 245000,
    dueLabel: 'Overdue · 4 days',
    status: 'Overdue',
  },
  {
    id: 'inv-2',
    number: 'INV-2044',
    client: 'Aether Retail Group',
    amount: 182000,
    dueLabel: 'Due in 3 days',
    status: 'Due Soon',
  },
  {
    id: 'inv-3',
    number: 'INV-2047',
    client: 'Saffron FinTech',
    amount: 135000,
    dueLabel: 'Due in 9 days',
    status: 'Scheduled',
  },
  {
    id: 'inv-4',
    number: 'INV-2049',
    client: 'Helios Biotech',
    amount: 80000,
    dueLabel: 'Due in 14 days',
    status: 'Scheduled',
  },
];

export const INITIAL_REMINDERS: PaymentReminder[] = [
  {
    id: 'rem-1',
    vendor: 'AWS & OpenAI API',
    amount: 142500,
    dueLabel: 'Due Dec 28',
    category: 'Cloud & AI',
    paid: false,
  },
  {
    id: 'rem-2',
    vendor: 'GST Advance Tax',
    amount: 196000,
    dueLabel: 'Due Dec 31',
    category: 'Compliance',
    paid: false,
  },
  {
    id: 'rem-3',
    vendor: 'Workspace & Fiber Lease',
    amount: 90000,
    dueLabel: 'Due Jan 02',
    category: 'Operations',
    paid: false,
  },
];

export const SALES_PIPELINE: PipelineStage[] = [
  { id: 'qual', stage: 'Qualified', deals: 14, value: 1850000, sharePct: 100, color: '#a8dadd' },
  { id: 'prop', stage: 'Proposal', deals: 8, value: 1240000, sharePct: 68, color: '#61b4b9' },
  { id: 'neg', stage: 'Negotiation', deals: 5, value: 890000, sharePct: 48, color: '#267d84' },
  { id: 'won', stage: 'Closed Won', deals: 6, value: 1120000, sharePct: 60, color: '#185960' },
];

export const PARTNERS_DATA: PartnerShare[] = [
  {
    id: 'p-1',
    name: 'Rahul Balaskandan',
    role: 'CEO',
    equityPct: 25,
    initials: 'RB',
    status: 'Scheduled',
  },
  {
    id: 'p-2',
    name: 'Ronnie A Jeffrey',
    role: 'CTO',
    equityPct: 25,
    initials: 'RJ',
    status: 'Scheduled',
  },
  {
    id: 'p-3',
    name: 'John Jusvin',
    role: 'COO',
    equityPct: 25,
    initials: 'JJ',
    status: 'Cleared',
  },
  {
    id: 'p-4',
    name: 'Ashwath',
    role: 'Creative Director',
    equityPct: 25,
    initials: 'AS',
    status: 'Cleared',
  },
];

export const INSIGHTS_DATA: InsightItem[] = [
  {
    id: 'ins-1',
    message: 'AI automation retainers grew 11.4% this month, lifting delivery margin to 46.8%.',
    actionLabel: 'View Performance',
    targetTab: 'Analytics',
  },
  {
    id: 'ins-2',
    message: 'Collecting INV-2041 (₹2,45,000) overdue from Northstar clears 38% of receivables.',
    actionLabel: 'Open Billing',
    targetTab: 'Invoices',
  },
  {
    id: 'ins-3',
    message: '78% of client GPU, hosting & AI API spend is recovered via automated pass-through billing.',
    actionLabel: 'Review Infrastructure',
    targetTab: 'Infra',
  },
  {
    id: 'ins-4',
    message: 'Negotiation stage holds ₹8,90,000 in 5 build & agent deals closing before quarter end.',
    actionLabel: 'Open Pipeline',
    targetTab: 'Sales',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n-1',
    title: 'Invoice overdue',
    detail: 'INV-2041 for Northstar Logistics (₹2,45,000) is 4 days past due.',
    time: '18 min ago',
    read: false,
  },
  {
    id: 'n-2',
    title: 'Settlement cleared',
    detail: 'Razorpay batch of ₹4,85,000 credited to Operating ••4821.',
    time: '3 hours ago',
    read: false,
  },
  {
    id: 'n-3',
    title: 'Tax reminder',
    detail: 'GST Advance Tax challan (₹1,96,000) is due Dec 31.',
    time: 'Yesterday',
    read: true,
  },
];

export const MONTHLY_COMPARISON = [
  { month: 'Jul', income: 1280000, expense: 760000 },
  { month: 'Aug', income: 1410000, expense: 820000 },
  { month: 'Sep', income: 1520000, expense: 880000 },
  { month: 'Oct', income: 1460000, expense: 910000 },
  { month: 'Nov', income: 1710000, expense: 945000 },
  { month: 'Dec', income: 1845000, expense: 982000 },
];

export function formatCurrency(value: number, decimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatCompactINR(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)}Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)}L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)}k`;
  return `${sign}₹${abs.toFixed(0)}`;
}

/**
 * Generates a smooth cubic Bezier SVG path through points.
 */
export function buildSmoothLinePath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const tension = 0.24;
    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;

    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return path;
}
