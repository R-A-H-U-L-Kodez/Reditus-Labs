export interface ProjectMilestone {
  id: string;
  title: string;
  dueDate: string;
  done: boolean;
}

export interface ProjectTask {
  id: string;
  title: string;
  assignee: string;
  status: 'Todo' | 'In Progress' | 'Done';
  billable: boolean;
  hours: number;
}

export interface ProjectResource {
  name: string;
  role: string;
  allocationPct: number;
  hourlyRate: number;
  billableHours: number;
  nonBillableHours: number;
}

export interface ProjectExpense {
  id: string;
  date: string;
  label: string;
  amount: number;
}

export interface ClientApproval {
  id: string;
  deliverable: string;
  submittedDate: string;
  status: 'Approved' | 'Pending' | 'Changes Requested';
}

export interface ProjectRecord {
  id: string;
  name: string;
  client: string;
  lead: string;
  status: 'On Track' | 'At Risk' | 'Completed';
  startDate: string;
  endDate: string;
  budget: number;
  billedAmount: number;
  milestones: ProjectMilestone[];
  tasks: ProjectTask[];
  resources: ProjectResource[];
  expenses: ProjectExpense[];
  approvals: ClientApproval[];
}

export const INITIAL_PROJECTS: ProjectRecord[] = [
  {
    id: 'prj-1',
    name: 'AI Support Agent & RAG Pipeline',
    client: 'Aether Retail Group',
    lead: 'Ananya Rao',
    status: 'On Track',
    startDate: '2026-11-01',
    endDate: '2027-01-25',
    budget: 420000,
    billedAmount: 302080,
    milestones: [
      { id: 'm1', title: 'Knowledge Base Audit & Chunking Spec', dueDate: '2026-11-12', done: true },
      { id: 'm2', title: 'Vector DB & Hybrid Retrieval Pipeline', dueDate: '2026-12-05', done: true },
      { id: 'm3', title: 'Guardrails, Evals & Helpdesk Widget', dueDate: '2026-12-28', done: false },
      { id: 'm4', title: 'Load Testing & Production Rollout', dueDate: '2027-01-20', done: false },
    ],
    tasks: [
      { id: 't1', title: 'Tune prompt guardrails & hallucination evals', assignee: 'Arjun Dev', status: 'In Progress', billable: true, hours: 18 },
      { id: 't2', title: 'Sync Shopify & Zendesk webhook ingestion', assignee: 'Kavya Nair', status: 'Done', billable: true, hours: 14 },
      { id: 't3', title: 'Sprint retro & latency trace review', assignee: 'Ananya Rao', status: 'Done', billable: false, hours: 6 },
      { id: 't4', title: 'Ship escalation handoff dashboard UI', assignee: 'Meera Iyer', status: 'Todo', billable: true, hours: 8 },
    ],
    resources: [
      { name: 'Ananya Rao', role: 'AI Delivery Lead', allocationPct: 45, hourlyRate: 2800, billableHours: 24, nonBillableHours: 8 },
      { name: 'Arjun Dev', role: 'Full-Stack Eng', allocationPct: 80, hourlyRate: 2200, billableHours: 52, nonBillableHours: 6 },
      { name: 'Kavya Nair', role: 'ML / Data Engineer', allocationPct: 60, hourlyRate: 2400, billableHours: 36, nonBillableHours: 4 },
    ],
    expenses: [
      { id: 'e1', date: '2026-11-19', label: 'OpenAI & Pinecone staging usage', amount: 18400 },
      { id: 'e2', date: '2026-12-08', label: 'GPU inference & eval cluster (AWS)', amount: 11200 },
    ],
    approvals: [
      { id: 'ap1', deliverable: 'RAG Architecture & Eval Rubric', submittedDate: '2026-11-14', status: 'Approved' },
      { id: 'ap2', deliverable: 'Agent Sandbox & Escalation UI', submittedDate: '2026-12-22', status: 'Pending' },
    ],
  },
  {
    id: 'prj-2',
    name: 'Autonomous Dispatch & Route API',
    client: 'Northstar Logistics',
    lead: 'Vikram Menon',
    status: 'At Risk',
    startDate: '2026-10-10',
    endDate: '2027-01-10',
    budget: 340000,
    billedAmount: 245000,
    milestones: [
      { id: 'm5', title: 'FastAPI Fleet Webhook Service', dueDate: '2026-11-01', done: true },
      { id: 'm6', title: 'Route Delay Forecasting Agent', dueDate: '2026-12-10', done: false },
      { id: 'm7', title: 'CI/CD Cutover & Ops Handover', dueDate: '2027-01-08', done: false },
    ],
    tasks: [
      { id: 't5', title: 'Patch GPS webhook retry queue (Redis)', assignee: 'Rohan S', status: 'In Progress', billable: true, hours: 22 },
      { id: 't6', title: 'API latency SLA post-mortem', assignee: 'Vikram Menon', status: 'Done', billable: false, hours: 9 },
      { id: 't7', title: 'Build automated exception Slack bot', assignee: 'Arjun Dev', status: 'Todo', billable: true, hours: 12 },
    ],
    resources: [
      { name: 'Vikram Menon', role: 'Tech Lead', allocationPct: 50, hourlyRate: 2600, billableHours: 28, nonBillableHours: 14 },
      { name: 'Rohan S', role: 'Backend Engineer', allocationPct: 75, hourlyRate: 2100, billableHours: 48, nonBillableHours: 10 },
    ],
    expenses: [
      { id: 'e3', date: '2026-11-28', label: 'Mapbox & Routing API overage', amount: 24800 },
      { id: 'e4', date: '2026-12-15', label: 'k6 load testing environment', amount: 16500 },
    ],
    approvals: [
      { id: 'ap3', deliverable: 'Fleet API Integration Sign-off', submittedDate: '2026-11-04', status: 'Approved' },
      { id: 'ap4', deliverable: 'Dispatch Alert Workflow Spec', submittedDate: '2026-12-19', status: 'Changes Requested' },
    ],
  },
  {
    id: 'prj-3',
    name: 'Multi-Agent Workflow Automation',
    client: 'Kestrel Dynamics',
    lead: 'Rahul Balaskandan',
    status: 'On Track',
    startDate: '2026-11-15',
    endDate: '2027-02-15',
    budget: 620000,
    billedAmount: 620000,
    milestones: [
      { id: 'm8', title: 'System Discovery & Integration Map', dueDate: '2026-12-01', done: true },
      { id: 'm9', title: 'LangGraph + n8n Orchestration Core', dueDate: '2027-01-12', done: true },
      { id: 'm10', title: 'Human-in-the-Loop Approval Portal', dueDate: '2027-02-10', done: false },
    ],
    tasks: [
      { id: 't8', title: 'Implement invoice OCR extraction node', assignee: 'Rahul Balaskandan', status: 'Done', billable: true, hours: 16 },
      { id: 't9', title: 'Build ERP REST sync & idempotency layer', assignee: 'Kavya Nair', status: 'In Progress', billable: true, hours: 20 },
      { id: 't10', title: 'Security & prompt-injection review', assignee: 'Arjun Dev', status: 'Done', billable: false, hours: 4 },
    ],
    resources: [
      { name: 'Rahul Balaskandan', role: 'Solutions Architect', allocationPct: 35, hourlyRate: 3800, billableHours: 22, nonBillableHours: 4 },
      { name: 'Kavya Nair', role: 'AI Engineer', allocationPct: 55, hourlyRate: 2400, billableHours: 38, nonBillableHours: 5 },
    ],
    expenses: [
      { id: 'e5', date: '2026-12-02', label: 'Anthropic & OCR API credits', amount: 14000 },
    ],
    approvals: [
      { id: 'ap5', deliverable: 'Orchestration Blueprint v2', submittedDate: '2026-12-18', status: 'Approved' },
    ],
  },
];

export const PROJECT_STATUS_STYLES: Record<ProjectRecord['status'], string> = {
  'On Track': 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]',
  'At Risk': 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]',
  Completed: 'bg-[#EBF4F4] text-[#247f86] dark:bg-[#162C30] dark:text-[#7ccfd5]',
};

export const APPROVAL_STATUS_STYLES: Record<ClientApproval['status'], string> = {
  Approved: 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]',
  Pending: 'bg-[#EBF4F4] text-[#247f86] dark:bg-[#162C30] dark:text-[#7ccfd5]',
  'Changes Requested': 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]',
};
