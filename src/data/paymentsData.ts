export type PaymentDirection = 'Incoming' | 'Outgoing';

export type PaymentMethod = 'Bank Transfer' | 'UPI' | 'Card' | 'Cash';

export type ReconciliationStatus = 'Reconciled' | 'Unreconciled' | 'Pending';

export type RefundStatus = 'Processed' | 'Processing' | 'Requested';

export interface PaymentRecord {
  id: string;
  date: string;
  direction: PaymentDirection;
  counterparty: string;
  method: PaymentMethod;
  reference: string;
  invoiceRef?: string;
  invoiceTotal?: number;
  amount: number;
  isPartial?: boolean;
  reconciliation: ReconciliationStatus;
  notes: string;
}

export interface ScheduledPayment {
  id: string;
  dueDate: string;
  direction: PaymentDirection;
  counterparty: string;
  method: PaymentMethod;
  category: string;
  amount: number;
  invoiceRef?: string;
  status: 'Scheduled' | 'Auto-pay' | 'Paid';
}

export interface RefundRecord {
  id: string;
  date: string;
  refundRef: string;
  paymentRef: string;
  invoiceRef: string;
  client: string;
  method: PaymentMethod;
  amount: number;
  reason: string;
  status: RefundStatus;
}

export interface ReceivableAgingBucket {
  id: string;
  bucket: string;
  sublabel: string;
  amount: number;
  invoices: number;
  color: string;
}

export interface LinkableInvoice {
  number: string;
  client: string;
  total: number;
  paidSoFar: number;
}

export const LINKABLE_INVOICES: LinkableInvoice[] = [
  { number: 'INV-2041', client: 'Northstar Logistics', total: 245000, paidSoFar: 0 },
  { number: 'INV-2044', client: 'Aether Retail Group', total: 302080, paidSoFar: 140000 },
  { number: 'INV-2046', client: 'Veridian Systems', total: 356832, paidSoFar: 0 },
  { number: 'INV-2048', client: 'Saffron FinTech', total: 135700, paidSoFar: 0 },
];

export const INITIAL_PAYMENTS: PaymentRecord[] = [
  {
    id: 'pay-1',
    date: '2026-12-23',
    direction: 'Incoming',
    counterparty: 'Aether Retail Group',
    method: 'Bank Transfer',
    reference: 'NEFT261223984102',
    invoiceRef: 'INV-2044',
    invoiceTotal: 302080,
    amount: 140000,
    isPartial: true,
    reconciliation: 'Reconciled',
    notes: 'First milestone tranche received; balance due on QA sign-off.',
  },
  {
    id: 'pay-2',
    date: '2026-12-21',
    direction: 'Outgoing',
    counterparty: 'AWS India Pvt Ltd',
    method: 'Card',
    reference: 'CARD-4829-112940',
    amount: 84200,
    reconciliation: 'Reconciled',
    notes: 'December production cluster & RDS hosting bill.',
  },
  {
    id: 'pay-3',
    date: '2026-12-19',
    direction: 'Incoming',
    counterparty: 'Helios Biotech',
    method: 'UPI',
    reference: 'UPI/635418209412/OKB',
    invoiceRef: 'INV-2049',
    invoiceTotal: 212400,
    amount: 212400,
    isPartial: false,
    reconciliation: 'Reconciled',
    notes: 'Settled in full via Razorpay UPI handle.',
  },
  {
    id: 'pay-4',
    date: '2026-12-16',
    direction: 'Incoming',
    counterparty: 'Kestrel Dynamics',
    method: 'Bank Transfer',
    reference: 'RTGS261216441908',
    invoiceRef: 'INV-2042',
    invoiceTotal: 620000,
    amount: 620000,
    isPartial: false,
    reconciliation: 'Reconciled',
    notes: 'Multi-Agent Workflow Automation retainer settlement.',
  },
  {
    id: 'pay-5',
    date: '2026-12-15',
    direction: 'Outgoing',
    counterparty: 'Reditus Team Payroll',
    method: 'Bank Transfer',
    reference: 'IMPS261215880219',
    amount: 465000,
    reconciliation: 'Reconciled',
    notes: 'Mid-month software & AI engineer disbursements.',
  },
  {
    id: 'pay-6',
    date: '2026-12-14',
    direction: 'Outgoing',
    counterparty: 'WeWork Bengaluru (Petty)',
    method: 'Cash',
    reference: 'CASH-2026-0419',
    amount: 14500,
    reconciliation: 'Unreconciled',
    notes: 'Offsite sprint room & pantry supplies voucher.',
  },
  {
    id: 'pay-7',
    date: '2026-12-12',
    direction: 'Incoming',
    counterparty: 'Solstice Health',
    method: 'UPI',
    reference: 'UPI/634901772310/HDF',
    invoiceRef: 'INV-2038',
    invoiceTotal: 150000,
    amount: 75000,
    isPartial: true,
    reconciliation: 'Pending',
    notes: '50% AI agent kickoff deposit awaiting bank statement match.',
  },
  {
    id: 'pay-8',
    date: '2026-12-10',
    direction: 'Outgoing',
    counterparty: 'GST Portal Challan',
    method: 'Bank Transfer',
    reference: 'CIN261210339412',
    amount: 112800,
    reconciliation: 'Pending',
    notes: 'Monthly GSTR-3B tax remittance.',
  },
];

export const INITIAL_SCHEDULED_PAYMENTS: ScheduledPayment[] = [
  {
    id: 'sch-1',
    dueDate: '2026-12-28',
    direction: 'Incoming',
    counterparty: 'Aether Retail Group',
    method: 'Bank Transfer',
    category: 'Balance payment',
    amount: 162080,
    invoiceRef: 'INV-2044',
    status: 'Scheduled',
  },
  {
    id: 'sch-2',
    dueDate: '2026-12-31',
    direction: 'Outgoing',
    counterparty: 'Reditus Team Payroll',
    method: 'Bank Transfer',
    category: 'Payroll',
    amount: 510000,
    status: 'Auto-pay',
  },
  {
    id: 'sch-3',
    dueDate: '2027-01-02',
    direction: 'Outgoing',
    counterparty: 'GitHub, Cursor & Linear',
    method: 'Card',
    category: 'Dev & AI Tools',
    amount: 28400,
    status: 'Auto-pay',
  },
  {
    id: 'sch-4',
    dueDate: '2027-01-05',
    direction: 'Outgoing',
    counterparty: 'WeWork Bengaluru',
    method: 'Bank Transfer',
    category: 'Office Lease',
    amount: 92000,
    status: 'Scheduled',
  },
  {
    id: 'sch-5',
    dueDate: '2027-01-17',
    direction: 'Incoming',
    counterparty: 'Veridian Systems',
    method: 'Bank Transfer',
    category: 'Annual Renewal',
    amount: 356832,
    invoiceRef: 'INV-2046',
    status: 'Scheduled',
  },
];

export const INITIAL_REFUNDS: RefundRecord[] = [
  {
    id: 'ref-1',
    date: '2026-12-20',
    refundRef: 'RFD-2026-08',
    paymentRef: 'NEFT261223984102',
    invoiceRef: 'INV-2044',
    client: 'Aether Retail Group',
    method: 'Bank Transfer',
    amount: 18000,
    reason: 'Duplicate eval sprint fee refunded',
    status: 'Processed',
  },
  {
    id: 'ref-2',
    date: '2026-12-24',
    refundRef: 'RFD-2026-09',
    paymentRef: 'UPI/634901772310/HDF',
    invoiceRef: 'INV-2038',
    client: 'Solstice Health',
    method: 'UPI',
    amount: 9500,
    reason: 'Scope downgrade credit reversal',
    status: 'Processing',
  },
  {
    id: 'ref-3',
    date: '2026-12-25',
    refundRef: 'RFD-2026-10',
    paymentRef: 'RTGS261216441908',
    invoiceRef: 'INV-2042',
    client: 'Kestrel Dynamics',
    method: 'Bank Transfer',
    amount: 12000,
    reason: 'Goodwill API SLA credit adjustment',
    status: 'Requested',
  },
];

export const RECEIVABLE_AGING_BUCKETS: ReceivableAgingBucket[] = [
  {
    id: 'current',
    bucket: 'Current (Not due)',
    sublabel: 'Within payment terms',
    amount: 356832,
    invoices: 1,
    color: '#0F766E',
  },
  {
    id: '1-30',
    bucket: '1–30 days overdue',
    sublabel: 'Gentle reminder sent',
    amount: 245000,
    invoices: 1,
    color: '#F6B95E',
  },
  {
    id: '31-60',
    bucket: '31–60 days overdue',
    sublabel: 'Escalation follow-up',
    amount: 162080,
    invoices: 1,
    color: '#B45309',
  },
  {
    id: '60+',
    bucket: '60+ days overdue',
    sublabel: 'Action required',
    amount: 48500,
    invoices: 1,
    color: '#B45309',
  },
];

export const TOTAL_BILLED_FOR_COLLECTION = 1324400;

export const RECONCILIATION_STYLES: Record<ReconciliationStatus, string> = {
  Reconciled:
    'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]',
  Pending:
    'bg-[#EBF4F4] text-[#247f86] dark:bg-[#162C30] dark:text-[#7ccfd5]',
  Unreconciled:
    'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]',
};

export const REFUND_STATUS_STYLES: Record<RefundStatus, string> = {
  Processed:
    'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]',
  Processing:
    'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]',
  Requested:
    'bg-[#eceeef] text-[#272c30] dark:bg-[#1e2022] dark:text-[#eef0f2]',
};

export const METHOD_BADGE_STYLES: Record<PaymentMethod, string> = {
  'Bank Transfer':
    'bg-[#e6f4f2] text-[#0F766E] dark:bg-[#0F766E]/25 dark:text-[#7ccfd5]',
  UPI:
    'bg-[#EBF4F4] text-[#247f86] dark:bg-[#162C30] dark:text-[#7ccfd5]',
  Card:
    'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]',
  Cash:
    'bg-[#eceeef] text-[#272c30] dark:bg-[#1e2022] dark:text-[#d8dfe2]',
};

export function generatePaymentReference(method: PaymentMethod): string {
  const suffix = String(Math.floor(100000 + Math.random() * 899999));
  if (method === 'Bank Transfer') return `NEFT2612${suffix}`;
  if (method === 'UPI') return `UPI/6354${suffix}/IND`;
  if (method === 'Card') return `CARD-4829-${suffix}`;
  return `CASH-2026-${suffix.slice(0, 4)}`;
}
