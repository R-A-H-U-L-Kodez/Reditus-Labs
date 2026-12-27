import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Square,
  Plus,
  MessageSquare,
  Trash2,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  PanelLeft,
  AlertCircle,
  X,
  FileSpreadsheet,
  Users,
  FolderKanban,
  Server,
  TrendingUp,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { MarkdownMessage } from './intelligence/MarkdownMessage';
import { INITIAL_CLIENTS } from '../data/clientsData';
import { INITIAL_PROJECTS } from '../data/projectsData';
import { INITIAL_BILLING_INVOICES, computeInvoiceTotals } from '../data/billingData';
import { INITIAL_PAYMENTS, RECEIVABLE_AGING_BUCKETS } from '../data/paymentsData';
import { INITIAL_DEALS } from '../data/crmData';
import { INITIAL_INFRA_ITEMS } from '../data/infraData';
import { INITIAL_PARTNERS, POOL_DISTRIBUTABLE_PROFIT } from '../data/partnersData';
import { INITIAL_EXPENSES } from '../data/expensesData';
import { formatCompactINR, MONTHLY_COMPARISON } from '../data/financeData';

type ThinkingDepth = 'low' | 'medium' | 'high';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  error?: boolean;
}

interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

const DEPTH_OPTIONS: { id: ThinkingDepth; label: string; hint: string }[] = [
  { id: 'low', label: 'Fast', hint: 'Quick answers' },
  { id: 'medium', label: 'Balanced', hint: 'Recommended' },
  { id: 'high', label: 'Deep', hint: 'Thorough analysis' },
];

const STARTER_PROMPTS = [
  {
    icon: FileSpreadsheet,
    title: 'Prioritize overdue invoices',
    prompt: 'Which invoices need follow-up first, and how much cash does collecting them unlock?',
  },
  {
    icon: TrendingUp,
    title: 'Client margin briefing',
    prompt: 'Compare YTD revenue, delivery cost, and margin across all 5 clients in a table and flag renewal risks.',
  },
  {
    icon: FolderKanban,
    title: 'Team workload & risks',
    prompt: 'How are Rahul, Ronnie, John, and Ashwath allocated across active projects, and what needs attention?',
  },
  {
    icon: Sparkles,
    title: 'Draft payment reminder',
    prompt: 'Draft a polite, firm follow-up email for Northstar Logistics regarding overdue invoice INV-2041.',
  },
];

const CONTEXT_SOURCES = [
  { icon: Users, label: 'Clients & Retainers' },
  { icon: FileSpreadsheet, label: 'Invoices & Aging' },
  { icon: FolderKanban, label: 'Projects & Team' },
  { icon: TrendingUp, label: 'CRM Pipeline' },
  { icon: Server, label: 'AI & Cloud Stack' },
];

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function buildWorkspaceSnapshot(): string {
  const clientLines = INITIAL_CLIENTS.map((c) => {
    const profit = c.totalRevenueYtd - c.deliveryCostYtd;
    const margin = c.totalRevenueYtd > 0 ? ((profit / c.totalRevenueYtd) * 100).toFixed(1) : '0';
    return `- ${c.name} (${c.status}, ${c.billingCycle}, Lead: ${c.accountManager}): YTD Rev ${formatCompactINR(c.totalRevenueYtd)}, Cost ${formatCompactINR(c.deliveryCostYtd)}, Margin ${margin}%, Retainer ${formatCompactINR(c.retainerValue)}, Outstanding ${formatCompactINR(c.outstandingBalance)}, Renewal ${c.renewalDate}`;
  }).join('\n');

  const invoiceLines = INITIAL_BILLING_INVOICES.map((inv) => {
    const { total } = computeInvoiceTotals(inv);
    const bal = Math.max(0, total - inv.paidAmount);
    return `- ${inv.number} ${inv.client}: ${inv.status}, Total ${formatCompactINR(total)}, Paid ${formatCompactINR(inv.paidAmount)}, Balance ${formatCompactINR(bal)}, Due ${inv.dueDate}`;
  }).join('\n');

  const agingLines = RECEIVABLE_AGING_BUCKETS.map(
    (b) => `- ${b.bucket}: ${formatCompactINR(b.amount)} (${b.invoices} inv)`
  ).join('\n');

  const projectLines = INITIAL_PROJECTS.map((p) => {
    const done = p.milestones.filter((m) => m.done).length;
    const res = p.resources
      .map((r) => `${r.name} (${r.role})`)
      .join('; ');
    return `- ${p.name} for ${p.client} [${p.status}, Lead: ${p.lead}]: Budget ${formatCompactINR(p.budget)}, Billed ${formatCompactINR(p.billedAmount)}, Milestones ${done}/${p.milestones.length}. Team: ${res}`;
  }).join('\n');

  const dealLines = INITIAL_DEALS.map(
    (d) => `- ${d.company} [${d.stage}, ${d.probability}%, Owner: ${d.rep}]: Value ${formatCompactINR(d.value)}, Next follow-up ${d.nextFollowUp}`
  ).join('\n');

  const infraTotal = INITIAL_INFRA_ITEMS.filter((i) => i.status !== 'Cancelled').reduce(
    (s, i) => s + i.monthlyCost,
    0
  );
  const infraRecovered = INITIAL_INFRA_ITEMS.filter((i) => i.status !== 'Cancelled').reduce(
    (s, i) => s + Math.round((i.monthlyCost * i.recoverablePct) / 100),
    0
  );
  const infraLines = INITIAL_INFRA_ITEMS.filter((i) => i.status !== 'Cancelled')
    .map((i) => `- ${i.name} (${i.category}): ${formatCompactINR(i.monthlyCost)}/mo, ${i.recoverablePct}% recoverable`)
    .join('\n');

  const partnerLines = INITIAL_PARTNERS.map(
    (p) => `- ${p.name} (${p.role}): ${p.ownershipPct}% equity, Capital ${formatCompactINR(p.capitalContributed)}, Pending settlement ${formatCompactINR(p.pendingSettlement)}`
  ).join('\n');

  const monthlyLines = MONTHLY_COMPARISON.map(
    (m) => `${m.month}: Rev ${formatCompactINR(m.income)} / Exp ${formatCompactINR(m.expense)}`
  ).join(' | ');

  const incomingMtd = INITIAL_PAYMENTS.filter((p) => p.direction === 'Incoming').reduce(
    (s, p) => s + p.amount,
    0
  );
  const pendingExp = INITIAL_EXPENSES.filter((e) => e.status === 'Pending');

  return [
    `SUMMARY: Monthly Revenue ₹18.45L, Monthly Expenses ₹9.82L, Net Profit ₹8.63L (46.8% margin), Bank Balance ₹48.6L, MRR ₹14.2L, Incoming Payments MTD ${formatCompactINR(incomingMtd)}, Distributable Profit Pool ${formatCompactINR(POOL_DISTRIBUTABLE_PROFIT)}.`,
    `6-MONTH TREND: ${monthlyLines}`,
    `\nCLIENTS:\n${clientLines}`,
    `\nINVOICES:\n${invoiceLines}`,
    `\nRECEIVABLE AGING:\n${agingLines}`,
    `\nPROJECTS & TEAM ALLOCATION:\n${projectLines}`,
    `\nCRM PIPELINE:\n${dealLines}`,
    `\nAI & CLOUD INFRASTRUCTURE (Total ${formatCompactINR(infraTotal)}/mo, Recovered ${formatCompactINR(infraRecovered)}/mo):\n${infraLines}`,
    `\nPARTNERS:\n${partnerLines}`,
    `\nPENDING EXPENSE REIMBURSEMENTS: ${pendingExp.map((e) => `${e.vendor} (${formatCompactINR(e.amount)} - ${e.category})`).join('; ')}`,
  ].join('\n');
}

function createEmptyThread(): ChatThread {
  return {
    id: `th-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'New chat',
    updatedAt: nowTimeLabel(),
    messages: [],
  };
}

export const IntelligenceView: React.FC = () => {
  const [threads, setThreads] = useState<ChatThread[]>(() => [createEmptyThread()]);
  const [activeThreadId, setActiveThreadId] = useState<string>(() => threads[0].id);
  const [draft, setDraft] = useState('');
  const [depth, setDepth] = useState<ThinkingDepth>('medium');
  const [streaming, setStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [mobileThreadsOpen, setMobileThreadsOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const workspaceSnapshot = useMemo(() => buildWorkspaceSnapshot(), []);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? threads[0],
    [threads, activeThreadId]
  );

  // Ensure activeThreadId stays valid if deleted
  useEffect(() => {
    if (!threads.some((t) => t.id === activeThreadId) && threads.length > 0) {
      setActiveThreadId(threads[0].id);
    }
  }, [threads, activeThreadId]);

  // Smooth auto-scroll on new tokens/messages
  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeThread?.messages.length, activeThread?.messages[activeThread.messages.length - 1]?.text]);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [draft]);

  const handleNewChat = () => {
    if (streaming) {
      abortRef.current?.abort();
      setStreaming(false);
    }
    const existingEmpty = threads.find((t) => t.messages.length === 0);
    if (existingEmpty) {
      setActiveThreadId(existingEmpty.id);
      setMobileThreadsOpen(false);
      return;
    }
    const next = createEmptyThread();
    setThreads((prev) => [next, ...prev]);
    setActiveThreadId(next.id);
    setDraft('');
    setMobileThreadsOpen(false);
  };

  const handleDeleteThread = (id: string) => {
    if (streaming && activeThreadId === id) {
      abortRef.current?.abort();
      setStreaming(false);
    }
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptyThread();
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (activeThreadId === id) {
        setActiveThreadId(remaining[0].id);
      }
      return remaining;
    });
  };

  const sendMessage = async (textOverride?: string, regenerateFromThreadId?: string) => {
    const prompt = (textOverride ?? draft).trim();
    if (!prompt || streaming) return;

    const targetId = regenerateFromThreadId ?? activeThread.id;
    const targetThread = threads.find((t) => t.id === targetId) ?? activeThread;
    const historyBase = regenerateFromThreadId
      ? targetThread.messages.filter((m) => !m.error).slice(0, -1)
      : targetThread.messages.filter((m) => !m.error);

    const userMsg: ChatMessage = {
      id: `m-u-${Date.now()}`,
      role: 'user',
      text: prompt,
      timestamp: nowTimeLabel(),
    };
    const assistantMsgId = `m-a-${Date.now()}`;
    const assistantPlaceholder: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      text: '',
      timestamp: nowTimeLabel(),
    };

    const conversationForApi = [
      ...historyBase.map((m) => ({ role: m.role, text: m.text })),
      { role: 'user' as const, text: prompt },
    ];

    setDraft('');
    setStreaming(true);

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== targetId) return t;
        const nextTitle =
          t.messages.length === 0
            ? prompt.length > 42
              ? `${prompt.slice(0, 42).trim()}…`
              : prompt
            : t.title;
        return {
          ...t,
          title: nextTitle,
          updatedAt: nowTimeLabel(),
          messages: regenerateFromThreadId
            ? [...historyBase, userMsg, assistantPlaceholder]
            : [...t.messages, userMsg, assistantPlaceholder],
        };
      })
    );

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/intelligence/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: conversationForApi,
          contextSnapshot: workspaceSnapshot,
          thinkingLevel: depth,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errMessage = 'Unable to reach Reditus Intelligence right now.';
        try {
          const payload = await response.json();
          if (payload?.error) errMessage = payload.error;
        } catch {
          // fallback message kept
        }
        throw new Error(errMessage);
      }

      if (!response.body) {
        throw new Error('Streaming response unavailable.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          const line = frame
            .split('\n')
            .find((l) => l.startsWith('data:'));
          if (!line) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;

          try {
            const event = JSON.parse(jsonStr);
            if (event.type === 'delta' && typeof event.text === 'string') {
              accumulated += event.text;
              setThreads((prev) =>
                prev.map((t) =>
                  t.id !== targetId
                    ? t
                    : {
                        ...t,
                        messages: t.messages.map((m) =>
                          m.id === assistantMsgId ? { ...m, text: accumulated } : m
                        ),
                      }
                )
              );
            } else if (event.type === 'error') {
              throw new Error(event.error || 'Error while generating response.');
            }
          } catch (parseErr) {
            if (parseErr instanceof Error && parseErr.message !== 'Unexpected end of JSON input') {
              throw parseErr;
            }
          }
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setThreads((prev) =>
          prev.map((t) =>
            t.id !== targetId
              ? t
              : {
                  ...t,
                  messages: t.messages
                    .filter((m) => !(m.id === assistantMsgId && !m.text.trim()))
                    .map((m) =>
                      m.id === assistantMsgId && !m.text.trim()
                        ? { ...m, text: 'Generation stopped.' }
                        : m
                    ),
                }
          )
        );
      } else {
        const message = err instanceof Error ? err.message : 'Something went wrong. Please retry.';
        setThreads((prev) =>
          prev.map((t) =>
            t.id !== targetId
              ? t
              : {
                  ...t,
                  messages: t.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, text: message, error: true } : m
                  ),
                }
          )
        );
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleRegenerate = (msgIndex: number) => {
    if (streaming) return;
    const prevUser = [...activeThread.messages.slice(0, msgIndex)]
      .reverse()
      .find((m) => m.role === 'user');
    if (!prevUser) return;
    sendMessage(prevUser.text, activeThread.id);
  };

  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const renderThreadRail = (closeDrawer?: () => void) => (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleNewChat}
          className="ordyne-newchat-btn flex-1 h-10 px-3.5 rounded-full text-[#171B1E] dark:text-[#EEF3F5] text-[13px] font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <span aria-hidden="true" className="ordyne-newchat-gradient" />
          <span aria-hidden="true" className="ordyne-newchat-rim absolute inset-0 rounded-full pointer-events-none" />
          <Plus className="relative z-10 w-4 h-4 text-[#0F766E] dark:text-[#45D1C2]" />
          <span className="relative z-10">New chat</span>
        </button>
        {closeDrawer && (
          <button
            type="button"
            aria-label="Close threads"
            onClick={closeDrawer}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#52686e] hover:bg-black/[0.06] dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto reditus-scroll flex flex-col gap-1">
        <div className="px-2 pb-1 text-[11px] font-medium text-[#5e7379] dark:text-[#93a6b0]">
          Conversations
        </div>
        {threads.map((thread) => {
          const isActive = thread.id === activeThread.id;
          return (
            <div
              key={thread.id}
              className={`group flex items-center gap-2 px-3 py-2.5 rounded-[14px] transition-colors ${
                isActive
                  ? 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]'
                  : 'text-[#2b4046] dark:text-[#d5e2e6] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveThreadId(thread.id);
                  closeDrawer?.();
                }}
                className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-75" />
                <span className="truncate text-[13px] font-medium">{thread.title}</span>
              </button>
              {threads.length > 1 && (
                <button
                  type="button"
                  aria-label={`Delete ${thread.title}`}
                  onClick={() => handleDeleteThread(thread.id)}
                  className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded-full flex items-center justify-center text-[#5e7379] hover:text-[#B45309] dark:hover:text-[#F6B95E] hover:bg-black/[0.05] dark:hover:bg-white/10 transition-opacity cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Live workspace context summary */}
      <div className="pt-3.5 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-col gap-2">
        <div className="px-1 text-[11px] font-medium text-[#5e7379] dark:text-[#93a6b0]">
          Workspace context
        </div>
        <div className="flex flex-col gap-1.5">
          {CONTEXT_SOURCES.map((src) => {
            const Icon = src.icon;
            return (
              <div
                key={src.label}
                className="flex items-center gap-2 px-2 py-1 text-[12px] text-[#42585e] dark:text-[#b2c4c8]"
              >
                <Icon className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#45D1C2] shrink-0" />
                <span className="truncate">{src.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const isEmpty = activeThread.messages.length === 0;

  return (
    <div className="flex gap-4 lg:gap-5 h-[calc(100vh-8.25rem)] min-h-[560px]">
      {/* Desktop Conversations Rail */}
      <aside className="hidden xl:flex w-[256px] shrink-0 glass-panel rounded-[26px] p-4 flex-col overflow-hidden">
        {renderThreadRail()}
      </aside>

      {/* Mobile / Tablet Thread Drawer */}
      {mobileThreadsOpen && (
        <div
          className="fixed inset-0 z-50 xl:hidden bg-black/45 backdrop-blur-sm flex"
          onClick={() => setMobileThreadsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[290px] max-w-[85vw] h-full bg-[#eef4f3]/95 dark:bg-[#0d1418]/98 backdrop-blur-xl border-r border-black/10 dark:border-white/10 p-4 flex flex-col"
          >
            {renderThreadRail(() => setMobileThreadsOpen(false))}
          </div>
        </div>
      )}

      {/* Main AI Chat Canvas */}
      <section className="flex-1 min-w-0 glass-panel rounded-[28px] flex flex-col overflow-hidden">
        {/* Top Chat Bar */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 shrink-0 border-b border-black/[0.055] dark:border-white/[0.07] bg-gradient-to-b from-white/50 to-transparent dark:from-white/[0.03] dark:to-transparent">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open conversations"
              onClick={() => setMobileThreadsOpen(true)}
              className="xl:hidden w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.07] flex items-center justify-center text-[#354c52] dark:text-[#cbd8dc] hover:text-[#0F766E] cursor-pointer shrink-0"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <div className="w-7 h-7 rounded-xl bg-[#E6F4F2] dark:bg-[#0F3130] flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#45D1C2]" />
            </div>
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-[#111e22] dark:text-white truncate">
                {isEmpty ? 'Reditus Intelligence' : activeThread.title}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Compact Reasoning Depth Switch */}
            <div
              className="inline-flex items-center p-0.5 rounded-full bg-black/[0.045] dark:bg-white/[0.07] border border-black/[0.04] dark:border-white/[0.06]"
              role="group"
              aria-label="Response depth"
            >
              {DEPTH_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.hint}
                  onClick={() => setDepth(opt.id)}
                  className={`px-2.5 sm:px-3 py-1 rounded-full text-[11.5px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    depth === opt.id
                      ? 'bg-[#0F766E] text-white shadow-sm'
                      : 'text-[#52686e] dark:text-[#a8bcc0] hover:text-[#111e22] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleNewChat}
              title="Start new chat"
              aria-label="Start new chat"
              className="xl:hidden w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.07] flex items-center justify-center text-[#354c52] dark:text-[#cbd8dc] hover:text-[#0F766E] cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Conversation Area */}
        <div className="flex-1 min-h-0 overflow-y-auto reditus-scroll px-4 sm:px-6 lg:px-8 py-6">
          {isEmpty ? (
            <div className="max-w-2xl mx-auto h-full flex flex-col justify-center gap-8 py-4">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-16 h-16 rounded-[22px] bg-white/80 dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.1] shadow-[0_14px_34px_-14px_rgba(15,118,110,0.45)] flex items-center justify-center">
                  <BrandMark className="w-9 h-9" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-[26px] sm:text-[30px] font-semibold tracking-[-0.03em] text-[#111e22] dark:text-white leading-tight">
                    What should we review, Rahul?
                  </h2>
                  <p className="text-[14px] text-[#52686e] dark:text-[#9cb2b7] max-w-md mx-auto">
                    Ask anything about revenue, overdue invoices, client margins, team workload, or draft client follow-ups.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STARTER_PROMPTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => sendMessage(item.prompt)}
                      className="group glass-inner rounded-[18px] p-4 text-left flex flex-col gap-2 hover:border-[#0F766E]/35 dark:hover:border-[#45D1C2]/35 hover:bg-white/85 dark:hover:bg-white/[0.07] transition-all cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-7 h-7 rounded-lg bg-[#E6F4F2] dark:bg-[#0F3130] flex items-center justify-center text-[#0F766E] dark:text-[#45D1C2]">
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <ArrowUp className="w-3.5 h-3.5 rotate-45 text-[#7c9298] group-hover:text-[#0F766E] dark:group-hover:text-[#45D1C2] transition-colors" />
                      </div>
                      <div>
                        <div className="text-[13.5px] font-semibold text-[#111e22] dark:text-white">
                          {item.title}
                        </div>
                        <p className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5 line-clamp-2 leading-relaxed">
                          {item.prompt}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto flex flex-col gap-6 pb-2">
              {activeThread.messages.map((msg, idx) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] sm:max-w-[75%] rounded-[20px] rounded-tr-[6px] bg-[#0F766E] text-white px-4 py-3 shadow-[0_10px_24px_-12px_rgba(15,118,110,0.65)]">
                        <p className="text-[14px] leading-relaxed whitespace-pre-wrap break-words">
                          {msg.text}
                        </p>
                      </div>
                    </div>
                  );
                }

                const isLast = idx === activeThread.messages.length - 1;
                const isThinking = isLast && streaming && !msg.text;

                return (
                  <div key={msg.id} className="group flex items-start gap-3.5">
                    <div className="w-8 h-8 rounded-xl bg-white/80 dark:bg-white/[0.07] border border-black/[0.06] dark:border-white/[0.1] flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                      <BrandMark className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      {msg.error ? (
                        <div className="rounded-[18px] bg-[#FEF3DF] dark:bg-[#2E200C] border border-[#D97706]/25 px-4 py-3 text-[13.5px] text-[#92400E] dark:text-[#F6B95E] flex items-start gap-2.5">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <p className="leading-relaxed">{msg.text}</p>
                            <button
                              type="button"
                              onClick={() => handleRegenerate(idx)}
                              className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#B45309] dark:text-[#F6B95E] hover:underline cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Retry
                            </button>
                          </div>
                        </div>
                      ) : isThinking ? (
                        <div className="inline-flex items-center gap-2.5 py-2 text-[13.5px] text-[#52686e] dark:text-[#a8bcc0]">
                          <span className="inline-flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] dark:bg-[#45D1C2] animate-bounce [animation-delay:-0.2s]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] dark:bg-[#45D1C2] animate-bounce [animation-delay:-0.1s]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] dark:bg-[#45D1C2] animate-bounce" />
                          </span>
                          <span>Analyzing your workspace…</span>
                        </div>
                      ) : (
                        <>
                          <MarkdownMessage content={msg.text} />
                          {isLast && streaming && (
                            <span className="inline-block w-1.5 h-4 ml-1 align-middle rounded-sm bg-[#0F766E] dark:bg-[#45D1C2] animate-pulse" />
                          )}
                          {!(isLast && streaming) && msg.text && (
                            <div className="flex items-center gap-1 mt-2 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={() => handleCopyMessage(msg.id, msg.text)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11.5px] font-medium text-[#52686e] dark:text-[#9cb2b7] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:text-[#111e22] dark:hover:text-white cursor-pointer"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#45D1C2]" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    Copy
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRegenerate(idx)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11.5px] font-medium text-[#52686e] dark:text-[#9cb2b7] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:text-[#111e22] dark:hover:text-white cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Regenerate
                              </button>
                              <span className="text-[11px] text-[#7c9298] ml-1.5 tabular-nums">
                                {msg.timestamp}
                              </span>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={scrollEndRef} />
            </div>
          )}
        </div>

        {/* Sticky Composer Dock */}
        <div className="px-4 sm:px-6 lg:px-8 pb-4 pt-2 shrink-0">
          <div className="max-w-3xl mx-auto">
            <div className="chatbox-beam-shell relative rounded-[22px]">
              <div
                aria-hidden="true"
                className="chatbox-beam-glow pointer-events-none absolute -inset-1 rounded-[24px]"
              />
              <div className="relative rounded-[22px] bg-white/88 dark:bg-[#111b20]/92 backdrop-blur-xl shadow-[0_14px_34px_-18px_rgba(14,32,37,0.35)] p-2.5 pl-4 flex items-end gap-2.5">
                <div
                  aria-hidden="true"
                  className="chatbox-beam-border pointer-events-none absolute inset-0 rounded-[22px]"
                />
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask Reditus Intelligence anything…"
                  className="relative z-10 flex-1 bg-transparent resize-none text-[14px] leading-relaxed text-[#171B1E] dark:text-[#EEF3F5] placeholder:text-[#8E98A0] dark:placeholder:text-[#7f949a] focus:outline-none py-1.5 max-h-[168px] reditus-scroll"
                />
                {streaming ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    aria-label="Stop generating"
                    title="Stop generating"
                    className="relative z-10 w-9 h-9 rounded-full bg-[#C83E2B] hover:bg-[#a93323] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => sendMessage()}
                    disabled={!draft.trim()}
                    aria-label="Send message"
                    title="Send message"
                    className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all ${
                      draft.trim()
                        ? 'bg-[#E8663A] hover:bg-[#D5582E] text-white shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] cursor-pointer'
                        : 'bg-black/[0.06] dark:bg-white/[0.08] text-[#8ba0a6] cursor-not-allowed'
                    }`}
                  >
                    <ArrowUp className="w-4 h-4" strokeWidth={2.4} />
                  </button>
                )}
              </div>
            </div>
            <p className="text-center text-[11px] text-[#6d8288] dark:text-[#8ea3a9] mt-2">
              Grounded in your live Reditus Labs data · Press Enter to send, Shift+Enter for a new line
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
