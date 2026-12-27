export type InvoiceStatus = 'Draft' | 'Sent' | 'Partially paid' | 'Paid' | 'Overdue';

export type PaymentTerms = 'Due on receipt' | 'Net 7' | 'Net 15' | 'Net 30' | 'Net 45';

export interface InvoiceLineItem {
  id: string;
  description: string;
  qty: number;
  rate: number;
}

export interface BillingInvoice {
  id: string;
  number: string;
  client: string;
  clientEmail: string;
  clientGstin: string;
  issueDate: string;
  dueDate: string;
  terms: PaymentTerms;
  status: InvoiceStatus;
  discountPct: number;
  taxPct: number; // e.g. GST 18%
  paidAmount: number;
  notes: string;
  items: InvoiceLineItem[];
  attachmentName?: string;
  attachmentUrl?: string;
}

export interface QuotationItem {
  id: string;
  number: string;
  client: string;
  clientEmail: string;
  validUntil: string;
  amount: number;
  taxPct: number;
  summary: string;
  status: 'Draft' | 'Sent' | 'Approved' | 'Converted';
}

export interface RecurringRetainer {
  id: string;
  client: string;
  clientEmail: string;
  cadence: 'Monthly' | 'Quarterly';
  amount: number;
  taxPct: number;
  nextRunDate: string;
  description: string;
  active: boolean;
}

export interface CreditNote {
  id: string;
  number: string;
  invoiceRef: string;
  client: string;
  amount: number;
  reason: string;
  issueDate: string;
}

export interface ReminderRule {
  id: string;
  label: string;
  timing: string;
  channel: 'Email' | 'Email + WhatsApp';
  enabled: boolean;
}

export function computeInvoiceTotals(inv: Pick<BillingInvoice, 'items' | 'discountPct' | 'taxPct'>) {
  const subtotal = inv.items.reduce((s, it) => s + it.qty * it.rate, 0);
  const discount = Math.round((subtotal * Math.max(0, inv.discountPct)) / 100);
  const taxable = Math.max(0, subtotal - discount);
  const tax = Math.round((taxable * Math.max(0, inv.taxPct)) / 100);
  const total = taxable + tax;
  return { subtotal, discount, taxable, tax, total };
}

export const PAYMENT_TERMS_DAYS: Record<PaymentTerms, number> = {
  'Due on receipt': 0,
  'Net 7': 7,
  'Net 15': 15,
  'Net 30': 30,
  'Net 45': 45,
};

export function addDaysToIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const INITIAL_BILLING_INVOICES: BillingInvoice[] = [
  {
    id: 'bi-1',
    number: 'INV-2041',
    client: 'Northstar Logistics',
    clientEmail: 'finance@northstarlogistics.in',
    clientGstin: '29AABCN4910F1Z5',
    issueDate: '2026-11-21',
    dueDate: '2026-12-21',
    terms: 'Net 30',
    status: 'Overdue',
    discountPct: 0,
    taxPct: 18,
    paidAmount: 0,
    notes: 'Please remit via NEFT/RTGS referencing INV-2041.',
    items: [
      { id: 'l1', description: 'Autonomous Dispatch API Phase 2', qty: 1, rate: 175000 },
      { id: 'l2', description: 'Redis Webhook Queue & Retry Integration', qty: 1, rate: 32627 },
    ],
  },
  {
    id: 'bi-2',
    number: 'INV-2042',
    client: 'Kestrel Dynamics',
    clientEmail: 'ap@kestreldynamics.io',
    clientGstin: '27AADCK8821K1Z2',
    issueDate: '2026-12-01',
    dueDate: '2026-12-16',
    terms: 'Net 15',
    status: 'Paid',
    discountPct: 5,
    taxPct: 18,
    paidAmount: 620000,
    notes: 'Thank you for your prompt settlement.',
    items: [
      { id: 'l3', description: 'Multi-Agent Workflow Automation Build', qty: 1, rate: 553077 },
    ],
  },
  {
    id: 'bi-3',
    number: 'INV-2044',
    client: 'Aether Retail Group',
    clientEmail: 'billing@aetherretail.in',
    clientGstin: '29AAECA3014L1Z9',
    issueDate: '2026-12-13',
    dueDate: '2026-12-28',
    terms: 'Net 15',
    status: 'Partially paid',
    discountPct: 0,
    taxPct: 18,
    paidAmount: 140000,
    notes: 'Balance payable upon final RAG eval sign-off.',
    items: [
      { id: 'l4', description: 'AI Support Agent & RAG Pipeline', qty: 1, rate: 220000 },
      { id: 'l5', description: 'Prompt Eval & Guardrail Tuning Sprint', qty: 2, rate: 18000 },
    ],
  },
  {
    id: 'bi-4',
    number: 'INV-2046',
    client: 'Veridian Systems',
    clientEmail: 'accounts@veridiansys.com',
    clientGstin: '33AACCV6192H1Z8',
    issueDate: '2026-12-18',
    dueDate: '2027-01-17',
    terms: 'Net 30',
    status: 'Sent',
    discountPct: 10,
    taxPct: 18,
    paidAmount: 0,
    notes: 'Annual internal AI copilot & engineering support renewal.',
    items: [
      { id: 'l6', description: 'Internal AI Copilot Seat License', qty: 12, rate: 28000 },
    ],
  },
  {
    id: 'bi-5',
    number: 'INV-2048',
    client: 'Saffron FinTech',
    clientEmail: 'treasury@saffronfintech.in',
    clientGstin: '27AAFCS7124B1Z4',
    issueDate: '2026-12-24',
    dueDate: '2027-01-08',
    terms: 'Net 15',
    status: 'Draft',
    discountPct: 0,
    taxPct: 18,
    paidAmount: 0,
    notes: 'Internal review pending before dispatching to client.',
    items: [
      { id: 'l7', description: 'Automated KYC Document OCR Microservice', qty: 1, rate: 115000 },
    ],
  },
  {
    id: 'bi-6',
    number: 'INV-2049',
    client: 'Helios Biotech',
    clientEmail: 'finance@heliosbiotech.in',
    clientGstin: '36AABCH5419R1Z1',
    issueDate: '2026-12-05',
    dueDate: '2026-12-12',
    terms: 'Net 7',
    status: 'Paid',
    discountPct: 0,
    taxPct: 18,
    paidAmount: 212400,
    notes: 'Settled via Razorpay payment link.',
    items: [
      { id: 'l8', description: 'Lab Telemetry API Integration', qty: 1, rate: 180000 },
    ],
  },
];

export const INITIAL_QUOTATIONS: QuotationItem[] = [
  {
    id: 'qt-1',
    number: 'QT-1018',
    client: 'Meridian Mobility',
    clientEmail: 'cto@meridianmobility.in',
    validUntil: '2027-01-15',
    amount: 420000,
    taxPct: 18,
    summary: 'AI dispatch agent & custom React fleet control portal',
    status: 'Approved',
  },
  {
    id: 'qt-2',
    number: 'QT-1021',
    client: 'Solstice Health',
    clientEmail: 'procurement@solsticehealth.in',
    validUntil: '2027-01-20',
    amount: 285000,
    taxPct: 18,
    summary: 'WhatsApp AI booking assistant & EHR webhook integration',
    status: 'Sent',
  },
  {
    id: 'qt-3',
    number: 'QT-1023',
    client: 'Orion Manufacturing',
    clientEmail: 'it@orionmfg.in',
    validUntil: '2027-01-31',
    amount: 540000,
    taxPct: 18,
    summary: 'Internal RAG knowledge copilot & ERP automation pipeline',
    status: 'Draft',
  },
];

export const INITIAL_RETAINERS: RecurringRetainer[] = [
  {
    id: 'ret-1',
    client: 'Kestrel Dynamics',
    clientEmail: 'ap@kestreldynamics.io',
    cadence: 'Monthly',
    amount: 210000,
    taxPct: 18,
    nextRunDate: '2027-01-01',
    description: 'AI automation & LLM eval maintenance retainer',
    active: true,
  },
  {
    id: 'ret-2',
    client: 'Veridian Systems',
    clientEmail: 'accounts@veridiansys.com',
    cadence: 'Quarterly',
    amount: 340000,
    taxPct: 18,
    nextRunDate: '2027-03-01',
    description: 'Dedicated full-stack & DevOps engineering pod',
    active: true,
  },
  {
    id: 'ret-3',
    client: 'Helios Biotech',
    clientEmail: 'finance@heliosbiotech.in',
    cadence: 'Monthly',
    amount: 95000,
    taxPct: 18,
    nextRunDate: '2027-01-05',
    description: 'Telemetry API monitoring & data ops SLA',
    active: false,
  },
];

export const INITIAL_CREDIT_NOTES: CreditNote[] = [
  {
    id: 'cn-1',
    number: 'CN-0014',
    invoiceRef: 'INV-2044',
    client: 'Aether Retail Group',
    amount: 18000,
    reason: 'Waived 1 extra prompt eval tuning sprint',
    issueDate: '2026-12-19',
  },
  {
    id: 'cn-2',
    number: 'CN-0015',
    invoiceRef: 'INV-2041',
    client: 'Northstar Logistics',
    amount: 12000,
    reason: 'API downtime SLA credit applied',
    issueDate: '2026-12-22',
  },
];

export const INITIAL_REMINDER_RULES: ReminderRule[] = [
  {
    id: 'rr-1',
    label: 'Upcoming due notice',
    timing: '3 days before due date',
    channel: 'Email',
    enabled: true,
  },
  {
    id: 'rr-2',
    label: 'Due date reminder',
    timing: 'On the due date at 9:00 AM',
    channel: 'Email + WhatsApp',
    enabled: true,
  },
  {
    id: 'rr-3',
    label: 'Overdue escalation',
    timing: '7 days after due date',
    channel: 'Email + WhatsApp',
    enabled: true,
  },
  {
    id: 'rr-4',
    label: 'Late fee notice',
    timing: '15 days after due date',
    channel: 'Email',
    enabled: false,
  },
];

export const STATUS_PILL_STYLES: Record<InvoiceStatus, string> = {
  Draft:
    'bg-[#eceeef] text-[#272c30] dark:bg-[#1e2022] dark:text-[#eef0f2]',
  Sent:
    'bg-[#EBF4F4] text-[#247f86] dark:bg-[#162C30] dark:text-[#7ccfd5]',
  'Partially paid':
    'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]',
  Paid:
    'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]',
  Overdue:
    'bg-[#FEF2F0] text-[#B83B28] border border-[#F3CBC1] dark:bg-[rgba(200,62,43,0.22)] dark:text-[#F88373] dark:border-[#C83E2B]/30',
};
