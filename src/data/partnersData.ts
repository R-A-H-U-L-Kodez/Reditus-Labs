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
    role: 'Managing Partner',
    initials: 'RB',
    email: 'rahul@redituslabs.in',
    ownershipPct: 45,
    capitalContributed: 1800000,
    withdrawnYtd: 480000,
    pendingSettlement: 186000,
    accentColor: '#0F766E',
  },
  {
    id: 'p-2',
    name: 'Ananya Rao',
    role: 'Partner · Growth & Delivery',
    initials: 'AR',
    email: 'ananya@redituslabs.in',
    ownershipPct: 30,
    capitalContributed: 1200000,
    withdrawnYtd: 320000,
    pendingSettlement: 124000,
    accentColor: '#2a9d8f',
  },
  {
    id: 'p-3',
    name: 'Vikram Menon',
    role: 'Partner · Engineering',
    initials: 'VM',
    email: 'vikram@redituslabs.in',
    ownershipPct: 25,
    capitalContributed: 1000000,
    withdrawnYtd: 250000,
    pendingSettlement: 120000,
    accentColor: '#D97706',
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
    amount: 215000,
    status: 'Settled',
    note: 'Monthly partner draw via NEFT',
  },
  {
    id: 'dist-2',
    date: '2026-12-05',
    period: 'Nov 2026',
    partnerId: 'p-2',
    partnerName: 'Ananya Rao',
    type: 'Profit Distribution',
    amount: 143300,
    status: 'Settled',
    note: 'Monthly partner draw via NEFT',
  },
  {
    id: 'dist-3',
    date: '2026-12-05',
    period: 'Nov 2026',
    partnerId: 'p-3',
    partnerName: 'Vikram Menon',
    type: 'Profit Distribution',
    amount: 119400,
    status: 'Settled',
    note: 'Monthly partner draw via NEFT',
  },
  {
    id: 'dist-4',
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
    id: 'dist-5',
    date: '2026-12-24',
    period: 'Dec 2026',
    partnerId: 'p-1',
    partnerName: 'Rahul Balaskandan',
    type: 'Withdrawal',
    amount: 186000,
    status: 'Pending',
    note: 'Scheduled year-end settlement',
  },
  {
    id: 'dist-6',
    date: '2026-12-24',
    period: 'Dec 2026',
    partnerId: 'p-2',
    partnerName: 'Ananya Rao',
    type: 'Withdrawal',
    amount: 124000,
    status: 'Pending',
    note: 'Scheduled year-end settlement',
  },
  {
    id: 'dist-7',
    date: '2026-12-24',
    period: 'Dec 2026',
    partnerId: 'p-3',
    partnerName: 'Vikram Menon',
    type: 'Withdrawal',
    amount: 120000,
    status: 'Pending',
    note: 'Scheduled year-end settlement',
  },
];
