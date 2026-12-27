export type DealStage = 'New' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Won' | 'Lost';

export type ActivePipelineStage = 'New' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Won';

export type LeadSource = 'Inbound' | 'Referral' | 'Outbound' | 'Partner' | 'LinkedIn';

export interface DealActivity {
  id: string;
  date: string;
  type: 'Meeting' | 'Call' | 'Email' | 'Proposal';
  summary: string;
  by: string;
}

export interface DealItem {
  id: string;
  company: string;
  contactName: string;
  contactEmail: string;
  value: number;
  probability: number; // 0-100
  stage: DealStage;
  source: LeadSource;
  rep: string;
  nextFollowUp: string;
  followUpDone?: boolean;
  proposalStatus?: 'Not sent' | 'Draft' | 'Sent' | 'Viewed' | 'Approved';
  proposalAmount?: number;
  lostReason?: string;
  convertedClientId?: string;
  notes: string;
  activities: DealActivity[];
}

export const PIPELINE_STAGES: {
  id: ActivePipelineStage;
  label: string;
  barColor: string;
  defaultProb: number;
}[] = [
  { id: 'New', label: 'New', barColor: '#a8dadd', defaultProb: 20 },
  { id: 'Qualified', label: 'Qualified', barColor: '#59b4b8', defaultProb: 45 },
  { id: 'Proposal', label: 'Proposal', barColor: '#E6A556', defaultProb: 65 },
  { id: 'Negotiation', label: 'Negotiation', barColor: '#E6A556', defaultProb: 85 },
  { id: 'Won', label: 'Won', barColor: '#247f86', defaultProb: 100 },
];

export const SALES_REPS = ['Rahul Balaskandan', 'Ronnie A Jeffrey', 'John Jusvin', 'Ashwath'];

export const LEAD_SOURCES: LeadSource[] = ['Inbound', 'Referral', 'Outbound', 'Partner', 'LinkedIn'];

export const INITIAL_DEALS: DealItem[] = [
  {
    id: 'dl-1',
    company: 'Atlas Studio',
    contactName: 'Karan Bedi',
    contactEmail: 'karan@atlasstudio.in',
    value: 280000,
    probability: 20,
    stage: 'New',
    source: 'Inbound',
    rep: 'John Jusvin',
    nextFollowUp: '2026-12-27',
    proposalStatus: 'Not sent',
    notes: 'Interested in AI SDR lead-qualification agent & automated HubSpot workflows.',
    activities: [
      { id: 'a1', date: '2026-12-23', type: 'Email', summary: 'Sent AI automation case deck and booked discovery call.', by: 'John Jusvin' },
    ],
  },
  {
    id: 'dl-2',
    company: 'Oak Digital',
    contactName: 'Nisha Kapoor',
    contactEmail: 'nisha@oakdigital.co',
    value: 195000,
    probability: 25,
    stage: 'New',
    source: 'LinkedIn',
    rep: 'Ronnie A Jeffrey',
    nextFollowUp: '2026-12-28',
    proposalStatus: 'Not sent',
    notes: '28-person agency seeking WhatsApp AI booking bot & CRM webhook automation.',
    activities: [
      { id: 'a2', date: '2026-12-24', type: 'Call', summary: 'Initial 15-min technical scoping call completed.', by: 'Ronnie A Jeffrey' },
    ],
  },
  {
    id: 'dl-3',
    company: 'Meridian Labs',
    contactName: 'Rohan Kulkarni',
    contactEmail: 'rohan@meridianlabs.in',
    value: 460000,
    probability: 50,
    stage: 'Qualified',
    source: 'Referral',
    rep: 'Rahul Balaskandan',
    nextFollowUp: '2026-12-26',
    proposalStatus: 'Draft',
    notes: 'Referred by Kestrel Dynamics. Needs internal RAG copilot & custom React portal.',
    activities: [
      { id: 'a3', date: '2026-12-19', type: 'Meeting', summary: 'Architecture walkthrough with CTO & ops lead.', by: 'Rahul Balaskandan' },
      { id: 'a4', date: '2026-12-22', type: 'Email', summary: 'Shared data-privacy overview and sample technical SOW.', by: 'Rahul Balaskandan' },
    ],
  },
  {
    id: 'dl-4',
    company: 'Slate Systems',
    contactName: 'Divya Nair',
    contactEmail: 'divya@slatesystems.io',
    value: 580000,
    probability: 70,
    stage: 'Proposal',
    source: 'Partner',
    rep: 'Ronnie A Jeffrey',
    nextFollowUp: '2026-12-29',
    proposalStatus: 'Sent',
    proposalAmount: 580000,
    notes: 'Formal Q1 multi-agent implementation proposal delivered with tiered SLA pricing.',
    activities: [
      { id: 'a5', date: '2026-12-17', type: 'Proposal', summary: 'Sent ₹5.8L AI workflow build & support proposal.', by: 'Ronnie A Jeffrey' },
      { id: 'a6', date: '2026-12-21', type: 'Call', summary: 'Addressed questions on sprint milestones & evals.', by: 'Ronnie A Jeffrey' },
    ],
  },
  {
    id: 'dl-5',
    company: 'Aspen Works',
    contactName: 'Siddharth Jain',
    contactEmail: 'sid@aspenworks.in',
    value: 740000,
    probability: 85,
    stage: 'Negotiation',
    source: 'Referral',
    rep: 'Rahul Balaskandan',
    nextFollowUp: '2026-12-26',
    proposalStatus: 'Viewed',
    proposalAmount: 740000,
    notes: 'Legal reviewing IP ownership & MSA; discussing milestone vs retainer schedule.',
    activities: [
      { id: 'a7', date: '2026-12-20', type: 'Meeting', summary: 'Commercial terms negotiation with procurement.', by: 'Rahul Balaskandan' },
    ],
  },
  {
    id: 'dl-6',
    company: 'Nova Creative',
    contactName: 'Tanya Deshmukh',
    contactEmail: 'tanya@novacreative.in',
    value: 390000,
    probability: 100,
    stage: 'Won',
    source: 'Inbound',
    rep: 'Ashwath',
    nextFollowUp: '2027-01-03',
    proposalStatus: 'Approved',
    proposalAmount: 390000,
    notes: 'Signed 12-month dedicated engineering & automation retainer. Kickoff first week of Jan.',
    activities: [
      { id: 'a8', date: '2026-12-23', type: 'Proposal', summary: 'Countersigned agreement received.', by: 'Ashwath' },
    ],
  },
  {
    id: 'dl-7',
    company: 'Vanguard Retail',
    contactName: 'Arjun Sethi',
    contactEmail: 'arjun@vanguardretail.in',
    value: 320000,
    probability: 0,
    stage: 'Lost',
    source: 'Outbound',
    rep: 'John Jusvin',
    nextFollowUp: '—',
    proposalStatus: 'Sent',
    proposalAmount: 320000,
    lostReason: 'AI budget frozen until FY27',
    notes: 'Revisit in April when next fiscal engineering budget opens.',
    activities: [
      { id: 'a9', date: '2026-12-11', type: 'Call', summary: 'CTO paused new automation builds for Q4.', by: 'John Jusvin' },
    ],
  },
  {
    id: 'dl-8',
    company: 'Beacon Freight',
    contactName: 'Prakash Rao',
    contactEmail: 'prakash@beaconfreight.com',
    value: 215000,
    probability: 0,
    stage: 'Lost',
    source: 'Outbound',
    rep: 'John Jusvin',
    nextFollowUp: '—',
    proposalStatus: 'Sent',
    proposalAmount: 215000,
    lostReason: 'Built in-house with internal team',
    notes: 'Chose to prototype agent workflows internally first.',
    activities: [],
  },
  {
    id: 'dl-9',
    company: 'Crestline Media',
    contactName: 'Sonal Verma',
    contactEmail: 'sonal@crestlinemedia.in',
    value: 165000,
    probability: 0,
    stage: 'Lost',
    source: 'LinkedIn',
    rep: 'Ashwath',
    nextFollowUp: '—',
    proposalStatus: 'Draft',
    lostReason: 'Pricing mismatch',
    notes: 'Needed a single no-code workflow below minimum project scope.',
    activities: [],
  },
];

export const PROPOSAL_STATUS_STYLES: Record<string, string> = {
  'Not sent': 'bg-[#eceeef] text-[#272c30] dark:bg-[#1e2022] dark:text-[#eef0f2]',
  Draft: 'bg-[#eceeef] text-[#272c30] dark:bg-[#1e2022] dark:text-[#eef0f2]',
  Sent: 'bg-[#EBF4F4] text-[#247f86] dark:bg-[#162C30] dark:text-[#7ccfd5]',
  Viewed: 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]',
  Approved: 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]',
};
