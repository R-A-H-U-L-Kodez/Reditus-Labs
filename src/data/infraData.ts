export type InfraCategory =
  | 'Cloud Hosting'
  | 'Software Subscription'
  | 'AI Tool'
  | 'API Usage'
  | 'Domain & SSL';

export interface InfraItem {
  id: string;
  name: string;
  provider: string;
  category: InfraCategory;
  monthlyCost: number;
  billingCycle: 'Monthly' | 'Annual';
  renewalDate: string;
  clientAllocated?: string;
  recoverablePct: number; // 0 to 100
  seatsUsed: number;
  seatsTotal: number;
  unused: boolean;
  status: 'Active' | 'Review' | 'Cancelled';
}

export const INITIAL_INFRA_ITEMS: InfraItem[] = [
  {
    id: 'inf-1',
    name: 'AWS EKS, RDS & GPU Inference',
    provider: 'AWS India',
    category: 'Cloud Hosting',
    monthlyCost: 62000,
    billingCycle: 'Monthly',
    renewalDate: '2027-01-01',
    clientAllocated: 'Aether Retail Group',
    recoverablePct: 65,
    seatsUsed: 1,
    seatsTotal: 1,
    unused: false,
    status: 'Active',
  },
  {
    id: 'inf-2',
    name: 'OpenAI, Anthropic & Gemini APIs',
    provider: 'LLM APIs',
    category: 'API Usage',
    monthlyCost: 34800,
    billingCycle: 'Monthly',
    renewalDate: '2027-01-03',
    clientAllocated: 'Kestrel Dynamics',
    recoverablePct: 80,
    seatsUsed: 1,
    seatsTotal: 1,
    unused: false,
    status: 'Active',
  },
  {
    id: 'inf-3',
    name: 'Cursor Team + GitHub Copilot',
    provider: 'Anysphere / GitHub',
    category: 'AI Tool',
    monthlyCost: 22400,
    billingCycle: 'Monthly',
    renewalDate: '2027-01-05',
    recoverablePct: 0,
    seatsUsed: 9,
    seatsTotal: 10,
    unused: false,
    status: 'Active',
  },
  {
    id: 'inf-4',
    name: 'Vercel Pro & Edge Bandwidth',
    provider: 'Vercel',
    category: 'Cloud Hosting',
    monthlyCost: 14500,
    billingCycle: 'Monthly',
    renewalDate: '2027-01-09',
    clientAllocated: 'Veridian Systems',
    recoverablePct: 100,
    seatsUsed: 4,
    seatsTotal: 4,
    unused: false,
    status: 'Active',
  },
  {
    id: 'inf-5',
    name: 'Google Workspace Business',
    provider: 'Google Cloud',
    category: 'Software Subscription',
    monthlyCost: 13200,
    billingCycle: 'Monthly',
    renewalDate: '2027-01-12',
    recoverablePct: 0,
    seatsUsed: 14,
    seatsTotal: 15,
    unused: false,
    status: 'Active',
  },
  {
    id: 'inf-6',
    name: 'Figma Organization Seats',
    provider: 'Figma',
    category: 'Software Subscription',
    monthlyCost: 11800,
    billingCycle: 'Monthly',
    renewalDate: '2027-01-14',
    recoverablePct: 0,
    seatsUsed: 2,
    seatsTotal: 6,
    unused: true,
    status: 'Review',
  },
  {
    id: 'inf-7',
    name: 'Mapbox & Routing API',
    provider: 'Mapbox',
    category: 'API Usage',
    monthlyCost: 19600,
    billingCycle: 'Monthly',
    renewalDate: '2027-01-18',
    clientAllocated: 'Northstar Logistics',
    recoverablePct: 90,
    seatsUsed: 1,
    seatsTotal: 1,
    unused: false,
    status: 'Active',
  },
  {
    id: 'inf-8',
    name: 'redituslabs.in + 6 client domains',
    provider: 'Cloudflare Registrar',
    category: 'Domain & SSL',
    monthlyCost: 3400,
    billingCycle: 'Annual',
    renewalDate: '2027-02-11',
    clientAllocated: 'Shared / Multi-client',
    recoverablePct: 50,
    seatsUsed: 7,
    seatsTotal: 7,
    unused: false,
    status: 'Active',
  },
  {
    id: 'inf-9',
    name: 'Pinecone Standard & LangSmith Evals',
    provider: 'Pinecone / LangChain',
    category: 'AI Tool',
    monthlyCost: 9200,
    billingCycle: 'Monthly',
    renewalDate: '2027-01-22',
    clientAllocated: 'Aether Retail Group',
    recoverablePct: 50,
    seatsUsed: 3,
    seatsTotal: 5,
    unused: false,
    status: 'Active',
  },
];

export const INFRA_CATEGORY_STYLES: Record<InfraCategory, string> = {
  'Cloud Hosting': 'bg-[#e6f4f2] text-[#0F766E] dark:bg-[#0F766E]/25 dark:text-[#7ccfd5]',
  'Software Subscription': 'bg-[#EBF4F4] text-[#247f86] dark:bg-[#162C30] dark:text-[#7ccfd5]',
  'AI Tool': 'bg-[#EBF4F4] text-[#247f86] dark:bg-[#162C30] dark:text-[#7ccfd5]',
  'API Usage': 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]',
  'Domain & SSL': 'bg-[#eceeef] text-[#272c30] dark:bg-[#1e2022] dark:text-[#d8dfe2]',
};
