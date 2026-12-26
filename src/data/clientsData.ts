export interface ClientInvoiceRow {
  number: string;
  date: string;
  amount: number;
  status: 'Paid' | 'Partially paid' | 'Sent' | 'Overdue';
}

export interface ClientDocument {
  id: string;
  title: string;
  type: 'MSA' | 'SOW' | 'NDA' | 'Tax / GST';
  updated: string;
  size: string;
}

export interface ClientCommEntry {
  id: string;
  date: string;
  channel: 'Meeting' | 'Email' | 'Call' | 'WhatsApp';
  summary: string;
  by: string;
}

export interface ClientRecord {
  id: string;
  name: string;
  industry: string;
  city: string;
  website: string;
  gstin: string;
  contactName: string;
  contactRole: string;
  contactEmail: string;
  contactPhone: string;
  accountManager: string;
  status: 'Active' | 'Onboarding' | 'At Risk';
  activeServices: string[];
  contractStart: string;
  contractEnd: string;
  renewalDate: string;
  billingCycle: 'Monthly' | 'Quarterly' | 'Annual';
  retainerValue: number;
  outstandingBalance: number;
  totalRevenueYtd: number;
  deliveryCostYtd: number;
  internalNotes: string;
  invoices: ClientInvoiceRow[];
  documents: ClientDocument[];
  communications: ClientCommEntry[];
}

export const INITIAL_CLIENTS: ClientRecord[] = [
  {
    id: 'cl-1',
    name: 'Kestrel Dynamics',
    industry: 'Industrial SaaS',
    city: 'Mumbai, MH',
    website: 'kestreldynamics.io',
    gstin: '27AADCK8821K1Z2',
    contactName: 'Raghav Mehta',
    contactRole: 'VP Engineering',
    contactEmail: 'raghav@kestreldynamics.io',
    contactPhone: '+91 98201 44120',
    accountManager: 'Rahul Balaskandan',
    status: 'Active',
    activeServices: ['Multi-Agent Workflow Automation', 'ERP API Sync', 'LLM Eval Retainer'],
    contractStart: '2026-01-01',
    contractEnd: '2026-12-31',
    renewalDate: '2027-01-15',
    billingCycle: 'Quarterly',
    retainerValue: 210000,
    outstandingBalance: 0,
    totalRevenueYtd: 1860000,
    deliveryCostYtd: 790000,
    internalNotes: 'High-retention anchor account. Scoping autonomous document extraction & AP agents for Q1 FY27.',
    invoices: [
      { number: 'INV-2042', date: '2026-12-01', amount: 620000, status: 'Paid' },
      { number: 'INV-2018', date: '2026-09-02', amount: 620000, status: 'Paid' },
      { number: 'INV-1984', date: '2026-06-01', amount: 620000, status: 'Paid' },
    ],
    documents: [
      { id: 'd1', title: 'Kestrel Master Services Agreement 2026', type: 'MSA', updated: '2026-01-04', size: '1.8 MB' },
      { id: 'd2', title: 'Multi-Agent Automation SOW', type: 'SOW', updated: '2026-09-25', size: '640 KB' },
      { id: 'd3', title: 'Mutual NDA — Executed', type: 'NDA', updated: '2025-12-18', size: '420 KB' },
    ],
    communications: [
      { id: 'c1', date: '2026-12-20', channel: 'Meeting', summary: 'Q4 architecture review & FY27 automation roadmap.', by: 'Rahul Balaskandan' },
      { id: 'c2', date: '2026-12-16', channel: 'Email', summary: 'Confirmed receipt of RTGS settlement for INV-2042.', by: 'Ananya Rao' },
    ],
  },
  {
    id: 'cl-2',
    name: 'Aether Retail Group',
    industry: 'Omnichannel Retail',
    city: 'Bengaluru, KA',
    website: 'aetherretail.in',
    gstin: '29AAECA3014L1Z9',
    contactName: 'Priya Sundaram',
    contactRole: 'Chief Operating Officer',
    contactEmail: 'priya@aetherretail.in',
    contactPhone: '+91 98450 88210',
    accountManager: 'Ananya Rao',
    status: 'Active',
    activeServices: ['AI Support Agent & RAG', 'Shopify Webhook Sync', 'MLOps Monitoring'],
    contractStart: '2026-04-01',
    contractEnd: '2027-03-31',
    renewalDate: '2027-03-10',
    billingCycle: 'Monthly',
    retainerValue: 165000,
    outstandingBalance: 162080,
    totalRevenueYtd: 1185000,
    deliveryCostYtd: 612000,
    internalNotes: 'Final QA & eval sign-off expected next week to release remaining balance on INV-2044.',
    invoices: [
      { number: 'INV-2044', date: '2026-12-13', amount: 302080, status: 'Partially paid' },
      { number: 'INV-2029', date: '2026-11-01', amount: 194700, status: 'Paid' },
    ],
    documents: [
      { id: 'd4', title: 'Aether Retail SOW — AI Support Agent', type: 'SOW', updated: '2026-04-02', size: '1.1 MB' },
      { id: 'd5', title: 'GST Registration Certificate', type: 'Tax / GST', updated: '2026-04-02', size: '310 KB' },
    ],
    communications: [
      { id: 'c3', date: '2026-12-23', channel: 'WhatsApp', summary: 'Shared first tranche NEFT receipt; eval review call booked.', by: 'Ananya Rao' },
      { id: 'c4', date: '2026-12-14', channel: 'Meeting', summary: 'Delivered agent handoff demo #2 for support leads.', by: 'Meera Iyer' },
    ],
  },
  {
    id: 'cl-3',
    name: 'Northstar Logistics',
    industry: 'Supply Chain & Freight',
    city: 'Bengaluru, KA',
    website: 'northstarlogistics.in',
    gstin: '29AABCN4910F1Z5',
    contactName: 'Karthik Rao',
    contactRole: 'Head of Operations',
    contactEmail: 'karthik@northstarlogistics.in',
    contactPhone: '+91 99001 77431',
    accountManager: 'Vikram Menon',
    status: 'At Risk',
    activeServices: ['Autonomous Dispatch API', 'Data Pipeline Support'],
    contractStart: '2026-02-15',
    contractEnd: '2027-02-14',
    renewalDate: '2027-02-01',
    billingCycle: 'Monthly',
    retainerValue: 135000,
    outstandingBalance: 245000,
    totalRevenueYtd: 940000,
    deliveryCostYtd: 645000,
    internalNotes: 'INV-2041 is overdue by 4 days. Applied ₹12k API downtime SLA credit note CN-0015.',
    invoices: [
      { number: 'INV-2041', date: '2026-11-21', amount: 245000, status: 'Overdue' },
      { number: 'INV-2019', date: '2026-10-15', amount: 159300, status: 'Paid' },
    ],
    documents: [
      { id: 'd6', title: 'Northstar Platform MSA', type: 'MSA', updated: '2026-02-15', size: '2.1 MB' },
      { id: 'd7', title: 'Dispatch API Phase 2 Addendum', type: 'SOW', updated: '2026-08-19', size: '780 KB' },
    ],
    communications: [
      { id: 'c5', date: '2026-12-22', channel: 'Call', summary: 'Follow-up on INV-2041; AP confirmed payout window Dec 30.', by: 'Vikram Menon' },
    ],
  },
  {
    id: 'cl-4',
    name: 'Veridian Systems',
    industry: 'Enterprise Cloud',
    city: 'Chennai, TN',
    website: 'veridiansys.com',
    gstin: '33AACCV6192H1Z8',
    contactName: 'Deepa Krishnan',
    contactRole: 'VP Product',
    contactEmail: 'deepa@veridiansys.com',
    contactPhone: '+91 98400 55391',
    accountManager: 'Rahul Balaskandan',
    status: 'Active',
    activeServices: ['Dedicated Engineering Pod', 'Internal AI Copilot Licensing'],
    contractStart: '2026-03-01',
    contractEnd: '2027-02-28',
    renewalDate: '2027-02-15',
    billingCycle: 'Annual',
    retainerValue: 340000,
    outstandingBalance: 356832,
    totalRevenueYtd: 1420000,
    deliveryCostYtd: 520000,
    internalNotes: 'Cleanest margin account in the portfolio. Annual renewal invoice INV-2046 dispatched on Dec 18.',
    invoices: [
      { number: 'INV-2046', date: '2026-12-18', amount: 356832, status: 'Sent' },
      { number: 'INV-1998', date: '2026-03-01', amount: 401200, status: 'Paid' },
    ],
    documents: [
      { id: 'd8', title: 'Enterprise Engineering & License MSA 2026', type: 'MSA', updated: '2026-03-01', size: '1.5 MB' },
    ],
    communications: [
      { id: 'c6', date: '2026-12-18', channel: 'Email', summary: 'Dispatched annual renewal invoice INV-2046.', by: 'Rahul Balaskandan' },
    ],
  },
  {
    id: 'cl-5',
    name: 'Helios Biotech',
    industry: 'Life Sciences',
    city: 'Hyderabad, TS',
    website: 'heliosbiotech.in',
    gstin: '36AABCH5419R1Z1',
    contactName: 'Dr. Vivek Nair',
    contactRole: 'Head of Labs',
    contactEmail: 'vivek@heliosbiotech.in',
    contactPhone: '+91 98660 22914',
    accountManager: 'Meera Iyer',
    status: 'Onboarding',
    activeServices: ['Lab Telemetry API', 'Automated Data Ops SLA'],
    contractStart: '2026-10-01',
    contractEnd: '2027-09-30',
    renewalDate: '2027-09-15',
    billingCycle: 'Monthly',
    retainerValue: 95000,
    outstandingBalance: 0,
    totalRevenueYtd: 325000,
    deliveryCostYtd: 185000,
    internalNotes: 'Paid promptly via UPI. Retainer paused briefly until Phase 2 IoT telemetry endpoints go live in January.',
    invoices: [
      { number: 'INV-2049', date: '2026-12-05', amount: 212400, status: 'Paid' },
    ],
    documents: [
      { id: 'd9', title: 'Helios Telemetry API SOW', type: 'SOW', updated: '2026-10-02', size: '910 KB' },
      { id: 'd10', title: 'Confidentiality & Data NDA', type: 'NDA', updated: '2026-09-20', size: '480 KB' },
    ],
    communications: [
      { id: 'c7', date: '2026-12-19', channel: 'Email', summary: 'Thanked team for rapid settlement of INV-2049.', by: 'Meera Iyer' },
    ],
  },
];

export const CLIENT_STATUS_STYLES: Record<ClientRecord['status'], string> = {
  Active: 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]',
  Onboarding: 'bg-[#EBF4F4] text-[#247f86] dark:bg-[#162C30] dark:text-[#7ccfd5]',
  'At Risk': 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]',
};
