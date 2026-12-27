export interface PartnerProfile {
  id: string;
  name: string;
  role: string;
  initials: string;
  email: string;
  ownershipPct: number;
  capitalContributed: number;
  withdrawnYtd: number;
  pendingSettlement: number;
  accentColor: string;
}

export interface DistributionEntry {
  id: string;
  date: string;
  period: string;
  partnerId: string;
  partnerName: string;
  type: 'Profit Distribution' | 'Capital Contribution' | 'Withdrawal';
  amount: number;
  status: 'Settled' | 'Pending';
  note: string;
}

export const POOL_DISTRIBUTABLE_PROFIT = 1480000;
export const WORKING_CAPITAL_RESERVE = 640000;
export const TARGET_RESERVE_AMOUNT = 750000;

export const INITIAL_PARTNERS: PartnerProfile[] = [
  {
    id: 'p-1',
    name: 'Rahul Balaskandan',
    role: 'CEO',
    initials: 'RB',
    email: 'rahul@redituslabs.in',
    ownershipPct: 25,
    capitalContributed: 1000000,
    withdrawnYtd: 262500,
    pendingSettlement: 103125,
    accentColor: '#0F766E',
  },
  {
    id: 'p-2',
    name: 'Ronnie A Jeffrey',
    role: 'CTO',
    initials: 'RJ',
    email: 'ronnie@redituslabs.in',
    ownershipPct: 25,
    capitalContributed: 1000000,
    withdrawnYtd: 262500,
    pendingSettlement: 103125,
    accentColor: '#2A9D8F',
  },
  {
    id: 'p-3',
    name: 'John Jusvin',
    role: 'COO',
    initials: 'JJ',
    email: 'john@redituslabs.in',
    ownershipPct: 25,
    capitalContributed: 1000000,
    withdrawnYtd: 262500,
    pendingSettlement: 103125,
    accentColor: '#D97706',
  },
  {
    id: 'p-4',
    name: 'Ashwath',
    role: 'Creative Director',
    initials: 'AS',
    email: 'ashwath@redituslabs.in',
    ownershipPct: 25,
    capitalContributed: 1000000,
    withdrawnYtd: 262500,
    pendingSettlement: 103125,
    accentColor: '#B45309',
  },
];

export const INITIAL_DISTRIBUTIONS: DistributionEntry[] = [
  {
    id: 'dist-1',
    date: '2026-12-05',
    period: 'Nov 2026',
    partnerId: 'p-1',
    partnerName: 'Rahul Balaskandan',
    type: 'Profit Distribution',
    amount: 119375,
    status: 'Settled',
    note: 'Monthly partner draw via NEFT (25%)',
  },
  {
    id: 'dist-2',
    date: '2026-12-05',
    period: 'Nov 2026',
    partnerId: 'p-2',
    partnerName: 'Ronnie A Jeffrey',
    type: 'Profit Distribution',
    amount: 119375,
    status: 'Settled',
    note: 'Monthly partner draw via NEFT (25%)',
  },
  {
    id: 'dist-3',
    date: '2026-12-05',
    period: 'Nov 2026',
    partnerId: 'p-3',
    partnerName: 'John Jusvin',
    type: 'Profit Distribution',
    amount: 119375,
    status: 'Settled',
    note: 'Monthly partner draw via NEFT (25%)',
  },
  {
    id: 'dist-4',
    date: '2026-12-05',
    period: 'Nov 2026',
    partnerId: 'p-4',
    partnerName: 'Ashwath',
    type: 'Profit Distribution',
    amount: 119375,
    status: 'Settled',
    note: 'Monthly partner draw via NEFT (25%)',
  },
  {
    id: 'dist-5',
    date: '2026-11-18',
    period: 'Q3 FY26',
    partnerId: 'p-1',
    partnerName: 'Rahul Balaskandan',
    type: 'Capital Contribution',
    amount: 250000,
    status: 'Settled',
    note: 'Working capital reserve top-up',
  },
  {
    id: 'dist-6',
    date: '2026-12-24',
    period: 'Dec 2026',
    partnerId: 'p-1',
    partnerName: 'Rahul Balaskandan',
    type: 'Withdrawal',
    amount: 103125,
    status: 'Pending',
    note: 'Scheduled year-end settlement (25%)',
  },
  {
    id: 'dist-7',
    date: '2026-12-24',
    period: 'Dec 2026',
    partnerId: 'p-2',
    partnerName: 'Ronnie A Jeffrey',
    type: 'Withdrawal',
    amount: 103125,
    status: 'Pending',
    note: 'Scheduled year-end settlement (25%)',
  },
  {
    id: 'dist-8',
    date: '2026-12-24',
    period: 'Dec 2026',
    partnerId: 'p-3',
    partnerName: 'John Jusvin',
    type: 'Withdrawal',
    amount: 103125,
    status: 'Pending',
    note: 'Scheduled year-end settlement (25%)',
  },
  {
    id: 'dist-9',
    date: '2026-12-24',
    period: 'Dec 2026',
    partnerId: 'p-4',
    partnerName: 'Ashwath',
    type: 'Withdrawal',
    amount: 103125,
    status: 'Pending',
    note: 'Scheduled year-end settlement (25%)',
  },
];
