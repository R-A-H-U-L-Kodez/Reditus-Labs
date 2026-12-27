import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  FilePlus2,
  Plus,
  X,
  Calendar,
  ReceiptText,
} from 'lucide-react';
import {
  MilestoneStatus,
  PROJECT_STATUS_STYLES,
  ProjectMilestone,
  ProjectRecord,
} from '../data/projectsData';
import { BillingInvoice } from '../data/billingData';
import { formatCurrency } from '../data/financeData';
import { ThemedCombobox, ThemedSelect } from './ThemedSelect';
import { InvoiceEditorModal } from './billing/InvoiceEditorModal';

const FOUNDERS = [
  'Rahul Balaskandan',
  'Ronnie A Jeffrey',
  'John Jusvin',
  'Ashwath',
];

const MILESTONE_DOT: Record<MilestoneStatus, string> = {
  'Not Started': '#6B7280',
  'In Progress': '#D97706',
  Completed: '#0F766E',
};

interface ProjectsViewProps {
  projects: ProjectRecord[];
  clientNames: string[];
  billingInvoices: BillingInvoice[];
  onUpdateProjects: React.Dispatch<React.SetStateAction<ProjectRecord[]>>;
  onSaveInvoice: (invoice: BillingInvoice) => void;
}

function getNextInvoiceNumber(existing: BillingInvoice[]): string {
  let maxNum = 2049;
  for (const inv of existing) {
    const match = inv.number.match(/(\d+)$/);
    if (match) {
      const val = parseInt(match[1], 10);
      if (val > maxNum) maxNum = val;
    }
  }
  return `INV-${maxNum + 1}`;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  projects,
  clientNames,
  billingInvoices,
  onUpdateProjects,
  onSaveInvoice,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectRecord['status']>('All');
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [addingMilestoneFor, setAddingMilestoneFor] = useState<string | null>(null);
  const [billingTarget, setBillingTarget] = useState<{
    projectId: string;
    projectName: string;
    client: string;
    milestone: ProjectMilestone;
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add Project modal state
  const [pName, setPName] = useState('');
  const [pClient, setPClient] = useState(clientNames[0] || '');
  const [pLead, setPLead] = useState(FOUNDERS[0]);
  const [pBudget, setPBudget] = useState('');
  const [pEnd, setPEnd] = useState('2027-03-31');

  // Add Milestone inline state
  const [mTitle, setMTitle] = useState('');
  const [mDue, setMDue] = useState('2027-01-31');
  const [mOwner, setMOwner] = useState(FOUNDERS[0]);
  const [mAmount, setMAmount] = useState('');

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((curr) => (curr === msg ? null : curr)), 3200);
  };

  const summary = useMemo(() => {
    const activeCount = projects.filter((p) => p.status !== 'Completed').length;
    const allMilestones = projects.flatMap((p) => p.milestones);
    const doneMilestones = allMilestones.filter((m) => m.done).length;
    const totalBudget = projects.reduce((s, p) => s + p.budget, 0);
    const readyToBill = allMilestones
      .filter((m) => m.done && !m.invoiceRef && (m.amount || 0) > 0)
      .reduce((s, m) => s + (m.amount || 0), 0);
    const readyCount = allMilestones.filter((m) => m.done && !m.invoiceRef).length;
    return {
      activeCount,
      doneMilestones,
      totalMilestones: allMilestones.length,
      totalBudget,
      readyToBill,
      readyCount,
    };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (statusFilter === 'All') return projects;
    return projects.filter((p) => p.status === statusFilter);
  }, [projects, statusFilter]);

  const updateProjectStatus = (projectId: string, nextStatus: ProjectRecord['status']) => {
    onUpdateProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, status: nextStatus } : p))
    );
  };

  const updateMilestoneStatus = (
    project: ProjectRecord,
    milestone: ProjectMilestone,
    nextStatus: MilestoneStatus
  ) => {
    const willBeDone = nextStatus === 'Completed';
    onUpdateProjects((prev) =>
      prev.map((p) =>
        p.id === project.id
          ? {
              ...p,
              milestones: p.milestones.map((m) =>
                m.id === milestone.id ? { ...m, status: nextStatus, done: willBeDone } : m
              ),
            }
          : p
      )
    );
    if (willBeDone && !milestone.done && !milestone.invoiceRef) {
      setBillingTarget({
        projectId: project.id,
        projectName: project.name,
        client: project.client,
        milestone: { ...milestone, status: 'Completed', done: true },
      });
    }
  };

  const updateMilestoneOwner = (projectId: string, milestoneId: string, owner: string) => {
    onUpdateProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              milestones: p.milestones.map((m) =>
                m.id === milestoneId ? { ...m, owner } : m
              ),
            }
          : p
      )
    );
  };

  const handleSaveMilestoneInvoice = (inv: BillingInvoice) => {
    onSaveInvoice(inv);
    if (billingTarget) {
      onUpdateProjects((prev) =>
        prev.map((p) =>
          p.id === billingTarget.projectId
            ? {
                ...p,
                billedAmount: p.billedAmount + (inv.items[0]?.rate || 0),
                milestones: p.milestones.map((m) =>
                  m.id === billingTarget.milestone.id
                    ? { ...m, invoiceRef: inv.number, done: true, status: 'Completed' }
                    : m
                ),
              }
            : p
        )
      );
      showNotice(`Logged ${inv.number} for "${billingTarget.milestone.title}".`);
    }
    setBillingTarget(null);
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim() || !pClient.trim()) return;
    const today = new Date().toISOString().slice(0, 10);
    const created: ProjectRecord = {
      id: `prj-${Date.now()}`,
      name: pName.trim(),
      client: pClient.trim(),
      lead: pLead,
      status: 'On Track',
      startDate: today,
      endDate: pEnd,
      budget: Math.max(0, Number(pBudget) || 0),
      billedAmount: 0,
      milestones: [],
      tasks: [],
      resources: [],
      expenses: [],
      approvals: [],
    };
    onUpdateProjects((prev) => [created, ...prev]);
    setPName('');
    setPBudget('');
    setNewProjectOpen(false);
    showNotice(`Created project "${created.name}".`);
  };

  const handleAddMilestone = (e: React.FormEvent, projectId: string) => {
    e.preventDefault();
    if (!mTitle.trim()) return;
    const ms: ProjectMilestone = {
      id: `ms-${Date.now()}`,
      title: mTitle.trim(),
      dueDate: mDue,
      done: false,
      owner: mOwner,
      status: 'Not Started',
      amount: Math.max(0, Number(mAmount) || 0),
    };
    onUpdateProjects((prev) =>
      prev.map((p) =>
        p.id === projectId ? { ...p, milestones: [...p.milestones, ms] } : p
      )
    );
    setMTitle('');
    setMAmount('');
    setAddingMilestoneFor(null);
    showNotice(`Added milestone "${ms.title}".`);
  };

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0F766E] text-white text-[13px] font-medium shadow-md"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* KPI Strip */}
      <section className="glass-panel rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
            Active client builds
          </span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#111e22] dark:text-white mt-2">
            {summary.activeCount}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
            Milestones completed
          </span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2] mt-2">
            {summary.doneMilestones} / {summary.totalMilestones}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
            Ready to invoice
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#B45309] dark:text-[#F6B95E]">
              {formatCurrency(summary.readyToBill, 0)}
            </span>
            <span className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
              {summary.readyCount} unbilled
            </span>
          </div>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
            Total project budget
          </span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#111e22] dark:text-white mt-2">
            {formatCurrency(summary.totalBudget, 0)}
          </span>
        </div>
      </section>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-black/[0.04] dark:bg-white/[0.06] overflow-x-auto">
          {(['All', 'On Track', 'At Risk', 'Completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'text-[#42585e] dark:text-[#b4c6ca] hover:text-[#111e22] dark:hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setNewProjectOpen(true)}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          New Project
        </button>
      </div>

      {/* Project List */}
      <div className="flex flex-col gap-5">
        {filteredProjects.length === 0 && (
          <div className="glass-panel rounded-[24px] p-10 text-center">
            <p className="text-[14px] font-semibold text-[#111e22] dark:text-white">
              No projects match "{statusFilter}"
            </p>
            <button
              type="button"
              onClick={() => setStatusFilter('All')}
              className="mt-2.5 h-8 px-4 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[12.5px] font-medium cursor-pointer"
            >
              Show all projects
            </button>
          </div>
        )}
        {filteredProjects.map((project) => {
          const doneCount = project.milestones.filter((m) => m.done).length;
          const totalCount = project.milestones.length;
          const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

          return (
            <section
              key={project.id}
              className="glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col gap-4"
            >
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white">
                      {project.name}
                    </h2>
                    <ThemedSelect<ProjectRecord['status']>
                      value={project.status}
                      onChange={(next) => updateProjectStatus(project.id, next)}
                      ariaLabel={`Status for ${project.name}`}
                      variant="pill"
                      menuMinWidth={148}
                      triggerClassName={PROJECT_STATUS_STYLES[project.status]}
                      options={[
                        { value: 'On Track', label: 'On Track', dotColor: '#0F766E' },
                        { value: 'At Risk', label: 'At Risk', dotColor: '#D97706' },
                        { value: 'Completed', label: 'Completed', dotColor: '#2A9D8F' },
                      ]}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7] mt-1">
                    <span className="font-medium text-[#1c3036] dark:text-[#d5e3e6]">
                      {project.client}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Lead: {project.lead}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Target {project.endDate}</span>
                  </div>
                </div>

                <div className="flex items-center gap-5 shrink-0 tabular-nums">
                  <div className="text-right">
                    <div className="text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                      Billed / Budget
                    </div>
                    <div className="text-[14.5px] font-semibold text-[#111e22] dark:text-white">
                      {formatCurrency(project.billedAmount, 0)}{' '}
                      <span className="text-[#6d8288] font-normal">
                        / {formatCurrency(project.budget, 0)}
                      </span>
                    </div>
                  </div>
                  <div className="text-right min-w-[64px]">
                    <div className="text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                      Progress
                    </div>
                    <div className="text-[14.5px] font-semibold text-[#0F766E] dark:text-[#45D1C2]">
                      {pct}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="h-2 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0F766E] dark:bg-[#2A9D8F] transition-[width] duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>

              {/* Milestones Table */}
              <div className="overflow-x-auto reditus-scroll">
                <table className="w-full text-left border-collapse min-w-[740px]">
                  <thead>
                    <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-[11.5px] font-medium text-[#60757b] dark:text-[#9ab0b5]">
                      <th className="pb-2.5 pr-3 w-10">Done</th>
                      <th className="pb-2.5 pr-3">Milestone / Deliverable</th>
                      <th className="pb-2.5 pr-3 w-[170px]">Owner</th>
                      <th className="pb-2.5 pr-3 w-[130px]">Due Date</th>
                      <th className="pb-2.5 pr-3 text-right w-[120px]">Fee</th>
                      <th className="pb-2.5 pr-3 w-[145px]">Status</th>
                      <th className="pb-2.5 text-right w-[132px]">Billing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
                    {project.milestones.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-5 text-center text-[12.5px] text-[#6d8288]"
                        >
                          No milestones added yet. Click "+ Add milestone" to break down deliverables and billing fees.
                        </td>
                      </tr>
                    ) : (
                      project.milestones.map((ms) => {
                        const status: MilestoneStatus =
                          ms.status || (ms.done ? 'Completed' : 'In Progress');
                        return (
                          <tr
                            key={ms.id}
                            className="hover:bg-white/35 dark:hover:bg-white/[0.03]"
                          >
                            <td className="py-3 pr-3">
                              <button
                                type="button"
                                aria-label={
                                  ms.done
                                    ? `Mark ${ms.title} incomplete`
                                    : `Mark ${ms.title} complete`
                                }
                                onClick={() =>
                                  updateMilestoneStatus(
                                    project,
                                    ms,
                                    ms.done ? 'In Progress' : 'Completed'
                                  )
                                }
                                className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                                  ms.done
                                    ? 'bg-[#0F766E] border-[#0F766E] text-white'
                                    : 'bg-white/75 dark:bg-white/[0.08] border-black/15 dark:border-white/20 hover:border-[#0F766E]'
                                }`}
                              >
                                {ms.done && <Check className="w-3.5 h-3.5" />}
                              </button>
                            </td>
                            <td className="py-3 pr-3">
                              <span
                                className={`font-medium ${
                                  ms.done
                                    ? 'text-[#5e7379] dark:text-[#9cb2b7]'
                                    : 'text-[#111e22] dark:text-white'
                                }`}
                              >
                                {ms.title}
                              </span>
                            </td>
                            <td className="py-3 pr-3">
                              <ThemedSelect
                                value={ms.owner || project.lead}
                                onChange={(owner) =>
                                  updateMilestoneOwner(project.id, ms.id, owner)
                                }
                                ariaLabel={`Owner for ${ms.title}`}
                                triggerClassName="h-8 text-[12px] rounded-lg"
                                options={FOUNDERS.map((f) => ({ value: f, label: f }))}
                              />
                            </td>
                            <td className="py-3 pr-3 tabular-nums text-[12.5px] text-[#52686e] dark:text-[#b4c6ca]">
                              <span className="inline-flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-[#6d8288]" />
                                {ms.dueDate}
                              </span>
                            </td>
                            <td className="py-3 pr-3 text-right tabular-nums font-semibold text-[#111e22] dark:text-white">
                              {ms.amount ? formatCurrency(ms.amount, 0) : '—'}
                            </td>
                            <td className="py-3 pr-3">
                              <ThemedSelect<MilestoneStatus>
                                value={status}
                                onChange={(next) =>
                                  updateMilestoneStatus(project, ms, next)
                                }
                                ariaLabel={`Status for ${ms.title}`}
                                variant="pill"
                                menuMinWidth={152}
                                triggerClassName={
                                  status === 'Completed'
                                    ? 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]'
                                    : status === 'In Progress'
                                      ? 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]'
                                      : 'bg-black/[0.06] text-[#42585e] dark:bg-white/[0.1] dark:text-[#b4c6ca]'
                                }
                                options={[
                                  { value: 'Not Started', label: 'Not Started', dotColor: MILESTONE_DOT['Not Started'] },
                                  { value: 'In Progress', label: 'In Progress', dotColor: MILESTONE_DOT['In Progress'] },
                                  { value: 'Completed', label: 'Completed', dotColor: MILESTONE_DOT.Completed },
                                ]}
                              />
                            </td>
                            <td className="py-3 text-right">
                              {ms.invoiceRef ? (
                                <span className="inline-flex items-center gap-1 text-[12px] font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2]">
                                  <ReceiptText className="w-3.5 h-3.5" />
                                  {ms.invoiceRef}
                                </span>
                              ) : ms.done ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBillingTarget({
                                      projectId: project.id,
                                      projectName: project.name,
                                      client: project.client,
                                      milestone: ms,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[11.5px] font-medium whitespace-nowrap cursor-pointer"
                                >
                                  <FilePlus2 className="w-3.5 h-3.5" />
                                  Log Invoice
                                </button>
                              ) : (
                                <span className="text-[11.5px] text-[#7c9298]">
                                  Unbilled
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Add milestone inline */}
              {addingMilestoneFor === project.id ? (
                <form
                  onSubmit={(e) => handleAddMilestone(e, project.id)}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]"
                >
                  <input
                    type="text"
                    required
                    value={mTitle}
                    onChange={(e) => setMTitle(e.target.value)}
                    placeholder="Deliverable title"
                    className="h-9 px-3 rounded-xl bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white lg:col-span-2"
                  />
                  <ThemedSelect
                    value={mOwner}
                    onChange={setMOwner}
                    ariaLabel="Milestone owner"
                    options={FOUNDERS.map((f) => ({ value: f, label: f }))}
                  />
                  <input
                    type="date"
                    value={mDue}
                    onChange={(e) => setMDue(e.target.value)}
                    className="h-9 px-2.5 rounded-xl bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[12.5px] text-[#111e22] dark:text-white"
                  />
                  <input
                    type="number"
                    min={0}
                    value={mAmount}
                    onChange={(e) => setMAmount(e.target.value)}
                    placeholder="Fee (₹)"
                    className="h-9 px-3 rounded-xl bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white"
                  />
                  <div className="flex items-center gap-1.5">
                    <button
                      type="submit"
                      className="flex-1 h-9 px-3 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[12.5px] font-medium cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingMilestoneFor(null)}
                      aria-label="Cancel add milestone"
                      className="w-9 h-9 rounded-xl bg-black/[0.05] dark:bg-white/10 flex items-center justify-center text-[#52686e] dark:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              ) : (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAddingMilestoneFor(project.id);
                      setMOwner(project.lead);
                    }}
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0F766E] dark:text-[#45D1C2] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add milestone
                  </button>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* New Project Modal */}
      {newProjectOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 dark:bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setNewProjectOpen(false)}
        >
          <form
            onSubmit={handleCreateProject}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[24px] bg-white/95 dark:bg-[#142228]/95 backdrop-blur-xl border border-white dark:border-white/10 shadow-2xl p-6 flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-semibold text-[#111e22] dark:text-white">
                New client project
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setNewProjectOpen(false)}
                className="cursor-pointer text-[#5b7177]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                Project Name
              </label>
              <input
                type="text"
                required
                autoFocus
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="e.g. Voice Concierge Automation"
                className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                Client
              </label>
              <ThemedCombobox
                required
                value={pClient}
                onChange={setPClient}
                suggestions={clientNames}
                placeholder="Select or enter client"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                  Project Lead
                </label>
                <ThemedSelect
                  value={pLead}
                  onChange={setPLead}
                  ariaLabel="Project lead"
                  options={FOUNDERS.map((f) => ({ value: f, label: f }))}
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                  Budget (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={pBudget}
                  onChange={(e) => setPBudget(e.target.value)}
                  placeholder="400000"
                  className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                Target Completion Date
              </label>
              <input
                type="date"
                value={pEnd}
                onChange={(e) => setPEnd(e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setNewProjectOpen(false)}
                className="h-9 px-4 rounded-xl bg-black/[0.05] dark:bg-white/10 text-[13px] font-semibold text-[#1c3036] dark:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium cursor-pointer"
              >
                Create Project
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Milestone Completion → Log Invoice Modal */}
      {billingTarget && (
        <InvoiceEditorModal
          nextNumber={getNextInvoiceNumber(billingInvoices)}
          clientNames={clientNames}
          prefill={{
            client: billingTarget.client,
            amount: billingTarget.milestone.amount || undefined,
            description: `${billingTarget.projectName} — ${billingTarget.milestone.title}`,
          }}
          onSave={handleSaveMilestoneInvoice}
          onClose={() => setBillingTarget(null)}
        />
      )}
    </div>
  );
};
