import React, { useEffect, useMemo, useState } from 'react';
import { Check, Play, Pause, Plus, Clock, CheckCircle2 } from 'lucide-react';
import {
  APPROVAL_STATUS_STYLES,
  ClientApproval,
  INITIAL_PROJECTS,
  PROJECT_STATUS_STYLES,
  ProjectRecord,
} from '../data/projectsData';
import { formatCurrency } from '../data/financeData';

export const ProjectsView: React.FC = () => {
  const [projects, setProjects] = useState<ProjectRecord[]>(INITIAL_PROJECTS);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_PROJECTS[0].id);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);

  // Quick add task & expense states
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskBillable, setNewTaskBillable] = useState(true);
  const [newExpLabel, setNewExpLabel] = useState('');
  const [newExpAmt, setNewExpAmt] = useState('');

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const project = projects.find((p) => p.id === selectedId) || projects[0];

  const calcStats = (p: ProjectRecord) => {
    const billableHrs = p.resources.reduce((s, r) => s + r.billableHours, 0);
    const nonBillableHrs = p.resources.reduce((s, r) => s + r.nonBillableHours, 0);
    const laborCost = p.resources.reduce(
      (s, r) => s + (r.billableHours + r.nonBillableHours) * r.hourlyRate,
      0
    );
    const expenseCost = p.expenses.reduce((s, e) => s + e.amount, 0);
    const totalCost = laborCost + expenseCost;
    const profit = p.budget - totalCost;
    const margin = p.budget > 0 ? (profit / p.budget) * 100 : 0;
    const doneMilestones = p.milestones.filter((m) => m.done).length;
    return { billableHrs, nonBillableHrs, laborCost, expenseCost, totalCost, profit, margin, doneMilestones };
  };

  const portfolio = useMemo(() => {
    const totalBudget = projects.reduce((s, p) => s + p.budget, 0);
    const totalSpent = projects.reduce((s, p) => s + calcStats(p).totalCost, 0);
    const totalProfit = totalBudget - totalSpent;
    const billable = projects.reduce((s, p) => s + calcStats(p).billableHrs, 0);
    return {
      totalBudget,
      totalSpent,
      avgMargin: totalBudget > 0 ? (totalProfit / totalBudget) * 100 : 0,
      billable,
    };
  }, [projects]);

  const activeStats = calcStats(project);

  const toggleMilestone = (mId: string) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === project.id
          ? { ...p, milestones: p.milestones.map((m) => (m.id === mId ? { ...m, done: !m.done } : m)) }
          : p
      )
    );
  };

  const cycleTaskStatus = (tId: string) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === project.id
          ? {
              ...p,
              tasks: p.tasks.map((t) =>
                t.id === tId
                  ? { ...t, status: t.status === 'Todo' ? 'In Progress' : t.status === 'In Progress' ? 'Done' : 'Todo' }
                  : t
              ),
            }
          : p
      )
    );
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === project.id
          ? {
              ...p,
              tasks: [
                ...p.tasks,
                {
                  id: `tk-${Date.now()}`,
                  title: newTaskTitle.trim(),
                  assignee: p.lead,
                  status: 'Todo',
                  billable: newTaskBillable,
                  hours: 4,
                },
              ],
            }
          : p
      )
    );
    setNewTaskTitle('');
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(newExpAmt) || 0);
    if (!newExpLabel.trim() || amt <= 0) return;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === project.id
          ? {
              ...p,
              expenses: [
                { id: `pe-${Date.now()}`, date: new Date().toISOString().slice(0, 10), label: newExpLabel.trim(), amount: amt },
                ...p.expenses,
              ],
            }
          : p
      )
    );
    setNewExpLabel('');
    setNewExpAmt('');
  };

  const logTimerHour = () => {
    const logged = Math.max(1, Math.round(timerSeconds / 3600));
    setProjects((prev) =>
      prev.map((p) =>
        p.id === project.id
          ? {
              ...p,
              resources: p.resources.map((r, i) =>
                i === 0 ? { ...r, billableHours: r.billableHours + logged } : r
              ),
            }
          : p
      )
    );
    setTimerRunning(false);
    setTimerSeconds(0);
  };

  const setApprovalStatus = (apId: string, status: ClientApproval['status']) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === project.id
          ? { ...p, approvals: p.approvals.map((a) => (a.id === apId ? { ...a, status } : a)) }
          : p
      )
    );
  };

  const formatTimer = (sec: number) => {
    const h = String(Math.floor(sec / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  return (
    <div className="flex flex-col gap-5">
      {/* KPI Strip */}
      <section className="glass-surface rounded-[24px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Active projects</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#111e22] dark:text-white mt-2">
            {projects.length}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Total budget</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#111e22] dark:text-white mt-2">
            {formatCurrency(portfolio.totalBudget, 0)}
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Billable hours logged</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#0F766E] dark:text-[#7ccfd5] mt-2">
            {portfolio.billable}h
          </span>
        </div>
        <div className="p-5 lg:px-6 flex flex-col justify-between min-h-[108px]">
          <span className="text-[13px] font-medium text-[#52686e] dark:text-[#a8bcc0]">Avg project margin</span>
          <span className="text-[clamp(1.35rem,1.8vw,1.9rem)] font-semibold tabular-nums text-[#0F766E] dark:text-[#45D1C2] mt-2">
            {portfolio.avgMargin.toFixed(1)}%
          </span>
        </div>
      </section>

      {/* Project Selector Pills + Live Timer */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {projects.map((p) => {
            const active = p.id === project.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`px-4 py-2 rounded-full text-[13px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0F766E] text-white shadow-sm'
                    : 'glass-pill-nav text-[#31474d] dark:text-[#b9ccd0]'
                }`}
              >
                {p.name}
              </button>
            );
          })}
        </div>
        <div className="inline-flex items-center gap-2.5 glass-pill-nav px-3.5 py-1.5 rounded-full self-start">
          <Clock className="w-4 h-4 text-[#0F766E] dark:text-[#7ccfd5]" />
          <span className="font-mono text-[13px] font-semibold tabular-nums text-[#111e22] dark:text-white">
            {formatTimer(timerSeconds)}
          </span>
          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            className="w-7 h-7 rounded-full bg-[#0F766E] text-white flex items-center justify-center cursor-pointer"
            aria-label={timerRunning ? 'Pause timer' : 'Start timer'}
          >
            {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
          </button>
          {timerSeconds > 0 && (
            <button
              type="button"
              onClick={logTimerHour}
              className="text-[11.5px] font-semibold text-[#0F766E] dark:text-[#7ccfd5] hover:underline cursor-pointer"
            >
              Log time
            </button>
          )}
        </div>
      </div>

      {/* Selected Project Detail */}
      <section className="glass-surface rounded-[24px] p-5 lg:p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-[20px] font-semibold text-[#111e22] dark:text-white">
                {project.name}
              </h2>
              <span className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${PROJECT_STATUS_STYLES[project.status]}`}>
                {project.status}
              </span>
            </div>
            <p className="text-[13px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5">
              {project.client} · Lead: {project.lead} · Timeline: {project.startDate} → {project.endDate}
            </p>
          </div>
          <div className="flex items-center gap-5 text-right">
            <div>
              <div className="text-[11.5px] text-[#6d8288]">Budget vs Spent</div>
              <div className="text-[15px] font-semibold tabular-nums text-[#111e22] dark:text-white">
                {formatCurrency(activeStats.totalCost, 0)} / {formatCurrency(project.budget, 0)}
              </div>
            </div>
            <div>
              <div className="text-[11.5px] text-[#6d8288]">Profitability</div>
              <div className="text-[15px] font-semibold tabular-nums text-[#0F766E] dark:text-[#7ccfd5]">
                {activeStats.margin.toFixed(1)}% ({formatCurrency(activeStats.profit, 0)})
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {/* Milestones */}
          <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-3">
            <div className="flex items-baseline justify-between">
              <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white">
                Project milestones
              </h3>
              <span className="text-[12px] font-semibold text-[#0F766E] tabular-nums">
                {activeStats.doneMilestones} / {project.milestones.length} complete
              </span>
            </div>
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {project.milestones.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMilestone(m.id)}
                  className="w-full py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        m.done
                          ? 'bg-[#0F766E] border-[#0F766E] text-white'
                          : 'border-black/20 dark:border-white/25'
                      }`}
                    >
                      {m.done && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span
                      className={`text-[13px] font-medium ${
                        m.done ? 'line-through text-[#6d8288]' : 'text-[#111e22] dark:text-white'
                      }`}
                    >
                      {m.title}
                    </span>
                  </span>
                  <span className="text-[11.5px] tabular-nums text-[#6d8288]">{m.dueDate}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Resource Allocation & Billable Split */}
          <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-3">
            <div className="flex items-baseline justify-between">
              <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white">
                Resource allocation & hours
              </h3>
              <span className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
                <strong className="text-[#0F766E] dark:text-[#7ccfd5]">{activeStats.billableHrs}h</strong> billable ·{' '}
                {activeStats.nonBillableHrs}h non-billable
              </span>
            </div>
            <div className="flex flex-col gap-3">
              {project.resources.map((r) => (
                <div key={r.name} className="flex flex-col gap-1">
                  <div className="flex justify-between text-[12.5px]">
                    <span className="font-semibold text-[#111e22] dark:text-white">
                      {r.name} <span className="font-normal text-[#6d8288]">· {r.role}</span>
                    </span>
                    <span className="tabular-nums text-[#52686e] dark:text-[#b4c6ca]">
                      {r.allocationPct}% alloc · {r.billableHours}h / {r.nonBillableHours}h
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-black/[0.05] dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0F766E]"
                      style={{ width: `${r.allocationPct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Task Assignments */}
          <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-3">
            <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white">
              Task assignments
            </h3>
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {project.tasks.map((t) => (
                <div key={t.id} className="py-2.5 flex items-center justify-between gap-2 text-[13px]">
                  <div className="min-w-0">
                    <div className="font-medium text-[#111e22] dark:text-white truncate">{t.title}</div>
                    <div className="text-[11.5px] text-[#6d8288]">
                      {t.assignee} · {t.hours}h · {t.billable ? 'Billable' : 'Non-billable'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => cycleTaskStatus(t.id)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 cursor-pointer ${
                      t.status === 'Done'
                        ? 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]'
                        : t.status === 'In Progress'
                          ? 'bg-[#EBF4F4] text-[#247f86] dark:bg-[#162C30] dark:text-[#7ccfd5]'
                          : 'bg-[#eceeef] text-[#272c30] dark:bg-[#1e2022] dark:text-[#eef0f2]'
                    }`}
                  >
                    {t.status}
                  </button>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddTask} className="flex gap-2 pt-2">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add task..."
                className="flex-1 h-9 px-3 rounded-lg bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[12.5px] text-[#111e22] dark:text-white"
              />
              <button
                type="button"
                onClick={() => setNewTaskBillable((b) => !b)}
                className="h-9 px-2.5 rounded-lg bg-black/[0.05] dark:bg-white/10 text-[11.5px] font-semibold text-[#111e22] dark:text-white cursor-pointer"
              >
                {newTaskBillable ? 'Billable' : 'Internal'}
              </button>
              <button
                type="submit"
                aria-label="Add task"
                className="h-9 px-3 rounded-lg bg-[#0F766E] text-white cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Project Expenses & Client Approvals */}
          <div className="flex flex-col gap-5">
            <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-3">
              <div className="flex items-baseline justify-between">
                <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white">
                  Project expenses
                </h3>
                <span className="text-[12.5px] font-semibold tabular-nums text-[#B45309] dark:text-[#F6B95E]">
                  {formatCurrency(activeStats.expenseCost, 0)}
                </span>
              </div>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[12.5px]">
                {project.expenses.map((ex) => (
                  <div key={ex.id} className="py-2 flex justify-between gap-2">
                    <span className="text-[#111e22] dark:text-white">{ex.label}</span>
                    <span className="tabular-nums font-semibold text-[#111e22] dark:text-white">
                      {formatCurrency(ex.amount, 0)}
                    </span>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddExpense} className="flex gap-2">
                <input
                  type="text"
                  value={newExpLabel}
                  onChange={(e) => setNewExpLabel(e.target.value)}
                  placeholder="Expense item"
                  className="flex-1 h-8 px-2.5 rounded-lg bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[12px] text-[#111e22] dark:text-white"
                />
                <input
                  type="number"
                  min={1}
                  value={newExpAmt}
                  onChange={(e) => setNewExpAmt(e.target.value)}
                  placeholder="₹"
                  className="w-24 h-8 px-2.5 rounded-lg bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[12px] tabular-nums text-[#111e22] dark:text-white"
                />
                <button
                  type="submit"
                  className="h-8 px-3 rounded-lg bg-[#0F766E] text-white text-[12px] font-semibold cursor-pointer"
                >
                  Add
                </button>
              </form>
            </div>

            <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
                <h3 className="text-[15.5px] font-semibold text-[#111e22] dark:text-white">
                  Client approvals
                </h3>
              </div>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[12.5px]">
                {project.approvals.map((ap) => (
                  <div key={ap.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium text-[#111e22] dark:text-white">{ap.deliverable}</div>
                      <div className="text-[11px] text-[#6d8288]">Submitted {ap.submittedDate}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${APPROVAL_STATUS_STYLES[ap.status]}`}>
                        {ap.status}
                      </span>
                      {ap.status !== 'Approved' && (
                        <button
                          type="button"
                          onClick={() => setApprovalStatus(ap.id, 'Approved')}
                          className="px-2 py-0.5 rounded-lg bg-[#0F766E] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
