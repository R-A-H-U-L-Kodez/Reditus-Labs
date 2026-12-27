import React, { useMemo, useState } from 'react';
import {
  FileText,
  FolderOpen,
  Folder,
  FolderPlus,
  Search,
  Upload,
  History,
  X,
  CheckCircle2,
  Building2,
  ChevronRight,
  Trash2,
  Download,
} from 'lucide-react';
import { INITIAL_CLIENTS } from '../data/clientsData';
import { ThemedSelect } from './ThemedSelect';
import { loadLocalState, saveLocalSlice } from '../lib/localStore';

type DocCategory =
  | 'Client Agreements'
  | 'Contracts'
  | 'Proposals'
  | 'Invoices'
  | 'Receipts'
  | 'Purchase Orders'
  | 'Company Documents';

interface DocVersion {
  version: string;
  date: string;
  author: string;
  note: string;
  fileName?: string;
  fileUrl?: string;
}

interface DocRecord {
  id: string;
  title: string;
  category: DocCategory;
  client: string; // Matches client folder name or 'Company / Internal'
  updated: string;
  size: string;
  currentVersion: string;
  fileName?: string;
  fileUrl?: string;
  versions: DocVersion[];
}

const COMPANY_FOLDER = 'Company / Internal';

const CATEGORIES: DocCategory[] = [
  'Client Agreements',
  'Contracts',
  'Proposals',
  'Invoices',
  'Receipts',
  'Purchase Orders',
  'Company Documents',
];

const CATEGORY_BADGE_STYLES: Record<DocCategory, string> = {
  'Client Agreements': 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]',
  Contracts: 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]',
  Proposals: 'bg-[#EBF4F4] text-[#2A9D8F] dark:bg-[#162C30] dark:text-[#8AD3CF]',
  Invoices: 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]',
  Receipts: 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]',
  'Purchase Orders': 'bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]',
  'Company Documents': 'bg-black/[0.06] text-[#283f45] dark:bg-white/10 dark:text-[#d8e6e9]',
};

const INITIAL_DOCS: DocRecord[] = [
  // Kestrel Dynamics
  {
    id: 'doc-1',
    title: 'Multi-Agent Automation MSA 2026',
    category: 'Client Agreements',
    client: 'Kestrel Dynamics',
    updated: '2026-12-10',
    size: '1.8 MB',
    currentVersion: 'v2.1',
    versions: [
      { version: 'v2.1', date: '2026-12-10', author: 'Rahul Balaskandan', note: 'Updated IP ownership, model privacy & FY27 renewal clause' },
      { version: 'v2.0', date: '2026-01-04', author: 'LexCorp Advisors', note: 'Countersigned annual MSA' },
    ],
  },
  {
    id: 'doc-2',
    title: 'ERP API Sync & Automation SOW',
    category: 'Contracts',
    client: 'Kestrel Dynamics',
    updated: '2026-09-25',
    size: '640 KB',
    currentVersion: 'v1.2',
    versions: [
      { version: 'v1.2', date: '2026-09-25', author: 'Rahul Balaskandan', note: 'Finalized deliverables & acceptance criteria' },
    ],
  },
  {
    id: 'doc-3',
    title: 'INV-2042 — Q4 Retainer Settlement',
    category: 'Invoices',
    client: 'Kestrel Dynamics',
    updated: '2026-12-01',
    size: '215 KB',
    currentVersion: 'v1.0',
    versions: [
      { version: 'v1.0', date: '2026-12-01', author: 'Billing System', note: 'Issued and paid via RTGS' },
    ],
  },
  // Aether Retail Group
  {
    id: 'doc-4',
    title: 'AI Support Agent & RAG SOW',
    category: 'Contracts',
    client: 'Aether Retail Group',
    updated: '2026-04-02',
    size: '1.1 MB',
    currentVersion: 'v1.4',
    versions: [
      { version: 'v1.4', date: '2026-04-02', author: 'Ronnie A Jeffrey', note: 'Added eval rubric and handoff SLA' },
    ],
  },
  {
    id: 'doc-5',
    title: 'INV-2044 — Phase 1 AI Support Agent',
    category: 'Invoices',
    client: 'Aether Retail Group',
    updated: '2026-12-13',
    size: '220 KB',
    currentVersion: 'v1.0',
    versions: [
      { version: 'v1.0', date: '2026-12-13', author: 'Billing System', note: 'Issued Net 15 GST tax invoice' },
    ],
  },
  {
    id: 'doc-6',
    title: 'Phase 2 Omnichannel Assistant Proposal',
    category: 'Proposals',
    client: 'Aether Retail Group',
    updated: '2026-12-18',
    size: '840 KB',
    currentVersion: 'v1.1',
    versions: [
      { version: 'v1.1', date: '2026-12-18', author: 'Ashwath', note: 'Updated WhatsApp & Shopify scoping estimate' },
    ],
  },
  // Northstar Logistics
  {
    id: 'doc-7',
    title: 'Northstar Platform MSA',
    category: 'Client Agreements',
    client: 'Northstar Logistics',
    updated: '2026-02-15',
    size: '2.1 MB',
    currentVersion: 'v1.0',
    versions: [
      { version: 'v1.0', date: '2026-02-15', author: 'John Jusvin', note: 'Executed platform services agreement' },
    ],
  },
  {
    id: 'doc-8',
    title: 'Dispatch API SOW Addendum',
    category: 'Contracts',
    client: 'Northstar Logistics',
    updated: '2026-11-04',
    size: '780 KB',
    currentVersion: 'v1.2',
    versions: [
      { version: 'v1.2', date: '2026-11-04', author: 'Ronnie A Jeffrey', note: 'Extended Redis retry & webhook milestone to Jan 2027' },
    ],
  },
  {
    id: 'doc-9',
    title: 'INV-2041 — Autonomous Dispatch API',
    category: 'Invoices',
    client: 'Northstar Logistics',
    updated: '2026-11-21',
    size: '210 KB',
    currentVersion: 'v1.0',
    versions: [
      { version: 'v1.0', date: '2026-11-21', author: 'Billing System', note: 'Overdue Net 30 invoice' },
    ],
  },
  // Veridian Systems
  {
    id: 'doc-10',
    title: 'Enterprise Engineering & License MSA',
    category: 'Client Agreements',
    client: 'Veridian Systems',
    updated: '2026-03-01',
    size: '1.5 MB',
    currentVersion: 'v1.0',
    versions: [
      { version: 'v1.0', date: '2026-03-01', author: 'Rahul Balaskandan', note: 'Signed annual dedicated pod agreement' },
    ],
  },
  {
    id: 'doc-11',
    title: 'INV-2046 — Annual Renewal',
    category: 'Invoices',
    client: 'Veridian Systems',
    updated: '2026-12-18',
    size: '230 KB',
    currentVersion: 'v1.0',
    versions: [
      { version: 'v1.0', date: '2026-12-18', author: 'Billing System', note: 'Dispatched annual renewal invoice' },
    ],
  },
  // Helios Biotech
  {
    id: 'doc-12',
    title: 'Confidentiality & Data NDA',
    category: 'Client Agreements',
    client: 'Helios Biotech',
    updated: '2026-09-20',
    size: '480 KB',
    currentVersion: 'v1.0',
    versions: [
      { version: 'v1.0', date: '2026-09-20', author: 'John Jusvin', note: 'Mutual NDA signed prior to telemetry integration' },
    ],
  },
  {
    id: 'doc-13',
    title: 'Telemetry API SOW',
    category: 'Contracts',
    client: 'Helios Biotech',
    updated: '2026-10-02',
    size: '910 KB',
    currentVersion: 'v1.0',
    versions: [
      { version: 'v1.0', date: '2026-10-02', author: 'John Jusvin', note: 'Phase 1 & Phase 2 scope signed' },
    ],
  },
  // Slate Systems (prospect)
  {
    id: 'doc-14',
    title: 'Multi-Agent Workflow Proposal',
    category: 'Proposals',
    client: 'Slate Systems',
    updated: '2026-12-17',
    size: '940 KB',
    currentVersion: 'v1.3',
    versions: [
      { version: 'v1.3', date: '2026-12-17', author: 'Ashwath', note: 'Added RAG eval rubric & tiered SLA pricing table' },
      { version: 'v1.0', date: '2026-12-11', author: 'Ronnie A Jeffrey', note: 'Initial technical scope sent for review' },
    ],
  },
  // Company / Internal
  {
    id: 'doc-15',
    title: 'AWS India & OpenAI — Dec 2026 Receipt',
    category: 'Receipts',
    client: COMPANY_FOLDER,
    updated: '2026-12-23',
    size: '310 KB',
    currentVersion: 'v1.0',
    versions: [
      { version: 'v1.0', date: '2026-12-23', author: 'Finance Ops', note: 'Paid via corporate card ••4829' },
    ],
  },
  {
    id: 'doc-16',
    title: 'PO-2026-019 — Mac Studio Dev Node',
    category: 'Purchase Orders',
    client: COMPANY_FOLDER,
    updated: '2026-12-08',
    size: '185 KB',
    currentVersion: 'v1.1',
    versions: [
      { version: 'v1.1', date: '2026-12-08', author: 'Ronnie A Jeffrey', note: 'Approved final GST breakup for local LLM eval rig' },
    ],
  },
  {
    id: 'doc-17',
    title: 'Reditus Labs — Incorporation, Security & GST Pack',
    category: 'Company Documents',
    client: COMPANY_FOLDER,
    updated: '2026-11-28',
    size: '3.4 MB',
    currentVersion: 'v3.0',
    versions: [
      { version: 'v3.0', date: '2026-11-28', author: 'Rahul Balaskandan', note: 'Added SOC2 readiness & revised Bengaluru address' },
    ],
  },
];

interface DocumentsViewProps {
  clientNames?: string[];
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({ clientNames }) => {
  const [docs, setDocsState] = useState<DocRecord[]>(() =>
    loadLocalState('workspaceDocs', INITIAL_DOCS)
  );
  const setDocs = (updater: DocRecord[] | ((prev: DocRecord[]) => DocRecord[])) => {
    setDocsState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveLocalSlice('workspaceDocs', next);
      return next;
    });
  };
  const [extraClients, setExtraClientsState] = useState<string[]>(() =>
    loadLocalState('workspaceExtraClients', [])
  );
  const setExtraClients = (updater: string[] | ((prev: string[]) => string[])) => {
    setExtraClientsState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveLocalSlice('workspaceExtraClients', next);
      return next;
    });
  };
  const [selectedClient, setSelectedClient] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<'All' | DocCategory>('All');
  const [query, setQuery] = useState('');
  const [historyDoc, setHistoryDoc] = useState<DocRecord | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Upload modal state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadClient, setUploadClient] = useState<string>(INITIAL_CLIENTS[0]?.name || COMPANY_FOLDER);
  const [uploadCategory, setUploadCategory] = useState<DocCategory>('Client Agreements');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadNote, setUploadNote] = useState('');
  const [uploadFileSize, setUploadFileSize] = useState('');
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadFileUrl, setUploadFileUrl] = useState('');

  // New Client Folder modal state
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3000);
  };

  // Unique list of client folders (live clients + extra folders + any doc client)
  const clientFolders = useMemo(() => {
    const names = new Set<string>();
    (clientNames && clientNames.length > 0 ? clientNames : INITIAL_CLIENTS.map((c) => c.name)).forEach(
      (name) => names.add(name)
    );
    extraClients.forEach((c) => names.add(c));
    docs.forEach((d) => {
      if (d.client !== COMPANY_FOLDER) names.add(d.client);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [clientNames, docs, extraClients]);

  const allFolderOptions = useMemo(
    () => [...clientFolders, COMPANY_FOLDER],
    [clientFolders]
  );

  const clientMetaMap = useMemo(() => {
    const map = new Map<string, { count: number; latest: string }>();
    for (const d of docs) {
      const prev = map.get(d.client);
      if (!prev) map.set(d.client, { count: 1, latest: d.updated });
      else {
        map.set(d.client, {
          count: prev.count + 1,
          latest: d.updated > prev.latest ? d.updated : prev.latest,
        });
      }
    }
    return map;
  }, [docs]);

  const latestOverallDate = useMemo(() => {
    if (!docs.length) return '—';
    return docs.reduce((max, d) => (d.updated > max ? d.updated : max), docs[0].updated);
  }, [docs]);

  // Filter by selected client + search
  const clientScopedDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return docs.filter((d) => {
      if (selectedClient !== 'All' && d.client !== selectedClient) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.client.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q)
      );
    });
  }, [docs, selectedClient, query]);

  // Count per document type inside current client scope
  const categoryCounts = useMemo(() => {
    const counts = new Map<DocCategory, number>();
    CATEGORIES.forEach((c) => counts.set(c, 0));
    clientScopedDocs.forEach((d) => counts.set(d.category, (counts.get(d.category) || 0) + 1));
    return counts;
  }, [clientScopedDocs]);

  // Filtered by selected document category
  const visibleDocs = useMemo(() => {
    if (selectedCategory === 'All') return clientScopedDocs;
    return clientScopedDocs.filter((d) => d.category === selectedCategory);
  }, [clientScopedDocs, selectedCategory]);

  // Group docs by document type so each document type has its own clean section
  const groupedByCategory = useMemo(() => {
    const map = new Map<DocCategory, DocRecord[]>();
    for (const cat of CATEGORIES) {
      const items = visibleDocs.filter((d) => d.category === cat);
      if (items.length > 0) map.set(cat, items);
    }
    return Array.from(map.entries());
  }, [visibleDocs]);

  const openUploadModal = (presetClient?: string, presetCategory?: DocCategory) => {
    setUploadClient(
      presetClient || (selectedClient !== 'All' ? selectedClient : clientFolders[0] || COMPANY_FOLDER)
    );
    setUploadCategory(presetCategory || (selectedCategory !== 'All' ? selectedCategory : 'Client Agreements'));
    setUploadTitle('');
    setUploadNote('');
    setUploadFileSize('');
    setUploadFileName('');
    setUploadFileUrl('');
    setUploadOpen(true);
  };

  const formatFileSize = (bytes: number) =>
    bytes >= 1024 * 1024
      ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`;

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (uploadFileUrl && uploadFileUrl.startsWith('blob:')) {
      URL.revokeObjectURL(uploadFileUrl);
    }
    const url = URL.createObjectURL(file);
    if (!uploadTitle.trim()) {
      setUploadTitle(file.name.replace(/\.[^.]+$/, ''));
    }
    setUploadFileName(file.name);
    setUploadFileUrl(url);
    setUploadFileSize(formatFileSize(file.size));
    e.target.value = '';
  };

  const handleUploadNewVersion = (docId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const size = formatFileSize(file.size);
    const today = new Date().toISOString().slice(0, 10);
    setDocs((prev) =>
      prev.map((d) => {
        if (d.id !== docId) return d;
        const match = d.currentVersion.match(/v(\d+)\.(\d+)/);
        const nextVersion = match ? `v${match[1]}.${Number(match[2]) + 1}` : `v${d.versions.length + 1}.0`;
        const updated: DocRecord = {
          ...d,
          updated: today,
          size,
          currentVersion: nextVersion,
          fileName: file.name,
          fileUrl: url,
          versions: [
            {
              version: nextVersion,
              date: today,
              author: 'Rahul Balaskandan',
              note: `Uploaded ${file.name}`,
              fileName: file.name,
              fileUrl: url,
            },
            ...d.versions,
          ],
        };
        if (historyDoc?.id === docId) setHistoryDoc(updated);
        return updated;
      })
    );
    showNotice(`Uploaded new file version (${file.name}).`);
    e.target.value = '';
  };

  const handleSubmitUpload = (e: React.FormEvent) => {
    e.preventDefault();
    const title = uploadTitle.trim();
    if (!title) return;
    const today = new Date().toISOString().slice(0, 10);
    const newDoc: DocRecord = {
      id: `doc-${Date.now()}`,
      title,
      category: uploadCategory,
      client: uploadClient,
      updated: today,
      size: uploadFileSize || 'Metadata only',
      currentVersion: 'v1.0',
      fileName: uploadFileName || undefined,
      fileUrl: uploadFileUrl || undefined,
      versions: [
        {
          version: 'v1.0',
          date: today,
          author: 'Rahul Balaskandan',
          note: uploadNote.trim() || (uploadFileName ? `Uploaded ${uploadFileName}` : 'Added document record'),
          fileName: uploadFileName || undefined,
          fileUrl: uploadFileUrl || undefined,
        },
      ],
    };
    setDocs((prev) => [newDoc, ...prev]);
    setSelectedClient(uploadClient);
    setUploadOpen(false);
    showNotice(`Saved "${title}" under ${uploadClient} → ${uploadCategory}.`);
  };

  const handleCreateClientFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newFolderName.trim();
    if (!name) return;
    if (!allFolderOptions.some((c) => c.toLowerCase() === name.toLowerCase())) {
      setExtraClients((prev) => [...prev, name]);
    }
    setSelectedClient(name);
    setSelectedCategory('All');
    setNewFolderName('');
    setNewFolderOpen(false);
    showNotice(`Created separate folder for "${name}".`);
  };

  const handleDeleteDoc = (id: string, title: string) => {
    setDocs((prev) => prev.filter((d) => d.id !== id));
    if (historyDoc?.id === id) setHistoryDoc(null);
    showNotice(`Removed "${title}".`);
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

      {/* Summary Strip */}
      <section className="glass-panel rounded-[24px] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] dark:divide-white/[0.07] overflow-hidden">
        <div className="p-5 flex items-center justify-between gap-3">
          <div>
            <div className="text-[12.5px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
              Client folders
            </div>
            <div className="text-[24px] font-semibold tracking-[-0.03em] text-[#111e22] dark:text-white tabular-nums mt-0.5">
              {clientFolders.length}
            </div>
          </div>
          <span className="w-9 h-9 rounded-[11px] bg-[#0F766E] text-white flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </span>
        </div>
        <div className="p-5 flex items-center justify-between gap-3">
          <div>
            <div className="text-[12.5px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
              Total documents
            </div>
            <div className="text-[24px] font-semibold tracking-[-0.03em] text-[#111e22] dark:text-white tabular-nums mt-0.5">
              {docs.length}
            </div>
          </div>
          <span className="w-9 h-9 rounded-[11px] bg-[#2A9D8F] text-white flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </span>
        </div>
        <div className="p-5 flex items-center justify-between gap-3">
          <div>
            <div className="text-[12.5px] font-medium text-[#52686e] dark:text-[#a8bcc0]">
              Last updated
            </div>
            <div className="text-[22px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white tabular-nums mt-0.5">
              {latestOverallDate}
            </div>
          </div>
          <span className="w-9 h-9 rounded-[11px] bg-[#D97706] text-white flex items-center justify-center shrink-0">
            <History className="w-4 h-4" />
          </span>
        </div>
      </section>

      {/* Main Split Workspace: Separate Client Folders + Separate Document Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Client Folders Panel */}
        <aside className="lg:col-span-4 xl:col-span-3 glass-panel rounded-[24px] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-[15px] font-semibold text-[#111e22] dark:text-white">
              Clients & Folders
            </h2>
            <button
              type="button"
              onClick={() => setNewFolderOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              New Client
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedClient('All');
                setSelectedCategory('All');
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-[13px] transition-colors cursor-pointer ${
                selectedClient === 'All'
                  ? 'bg-[#0F766E] text-white font-semibold shadow-sm'
                  : 'text-[#1c3036] dark:text-[#e6eff1] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                {selectedClient === 'All' ? (
                  <FolderOpen className="w-4 h-4 shrink-0" />
                ) : (
                  <Folder className="w-4 h-4 shrink-0 text-[#0F766E] dark:text-[#45D1C2]" />
                )}
                <span className="truncate">All Clients</span>
              </span>
              <span
                className={`text-[11.5px] tabular-nums font-semibold ${
                  selectedClient === 'All' ? 'text-white/90' : 'text-[#5e7379] dark:text-[#9cb2b7]'
                }`}
              >
                {docs.length}
              </span>
            </button>

            <div className="my-1 border-t border-black/[0.06] dark:border-white/[0.08]" />

            {clientFolders.map((clientName) => {
              const meta = clientMetaMap.get(clientName);
              const isAct = selectedClient === clientName;
              return (
                <button
                  key={clientName}
                  type="button"
                  onClick={() => {
                    setSelectedClient(clientName);
                    setSelectedCategory('All');
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-[13px] transition-colors cursor-pointer ${
                    isAct
                      ? 'bg-[#0F766E] text-white font-semibold shadow-sm'
                      : 'text-[#1c3036] dark:text-[#e6eff1] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    {isAct ? (
                      <FolderOpen className="w-4 h-4 shrink-0" />
                    ) : (
                      <Folder className="w-4 h-4 shrink-0 text-[#2A9D8F] dark:text-[#8AD3CF]" />
                    )}
                    <span className="truncate">{clientName}</span>
                  </span>
                  <span
                    className={`text-[11.5px] tabular-nums font-semibold shrink-0 ${
                      isAct ? 'text-white/90' : 'text-[#5e7379] dark:text-[#9cb2b7]'
                    }`}
                  >
                    {meta?.count ?? 0}
                  </span>
                </button>
              );
            })}

            <div className="my-1 border-t border-black/[0.06] dark:border-white/[0.08]" />

            {/* Dedicated Company / Internal Folder */}
            {(() => {
              const meta = clientMetaMap.get(COMPANY_FOLDER);
              const isAct = selectedClient === COMPANY_FOLDER;
              return (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedClient(COMPANY_FOLDER);
                    setSelectedCategory('All');
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-[13px] transition-colors cursor-pointer ${
                    isAct
                      ? 'bg-[#D97706] text-white font-semibold shadow-sm'
                      : 'text-[#1c3036] dark:text-[#e6eff1] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    {isAct ? (
                      <FolderOpen className="w-4 h-4 shrink-0" />
                    ) : (
                      <Folder className="w-4 h-4 shrink-0 text-[#D97706] dark:text-[#F6B95E]" />
                    )}
                    <span className="truncate">{COMPANY_FOLDER}</span>
                  </span>
                  <span
                    className={`text-[11.5px] tabular-nums font-semibold shrink-0 ${
                      isAct ? 'text-white/90' : 'text-[#5e7379] dark:text-[#9cb2b7]'
                    }`}
                  >
                    {meta?.count ?? 0}
                  </span>
                </button>
              );
            })()}
          </div>
        </aside>

        {/* Right: Selected Client Documents Grouped by Document Type */}
        <section className="lg:col-span-8 xl:col-span-9 glass-panel rounded-[24px] p-5 lg:p-6 flex flex-col gap-5">
          {/* Header & Breadcrumb */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#5e7379] dark:text-[#9cb2b7]">
                <button
                  type="button"
                  onClick={() => setSelectedClient('All')}
                  className="hover:text-[#0F766E] dark:hover:text-[#45D1C2] cursor-pointer"
                >
                  Documents
                </button>
                <ChevronRight className="w-3.5 h-3.5" />
                <span className="text-[#111e22] dark:text-white font-semibold truncate">
                  {selectedClient === 'All' ? 'All Clients' : selectedClient}
                </span>
              </div>
              <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111e22] dark:text-white mt-0.5 truncate">
                {selectedClient === 'All' ? 'All client documents' : selectedClient}
              </h2>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="relative flex-1 sm:w-56">
                <Search className="w-4 h-4 text-[#63787e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search documents..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-white/80 dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/10 text-[13px] text-[#111e22] dark:text-white"
                />
              </div>
              <button
                type="button"
                onClick={() => openUploadModal()}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-4 h-4" />
                Add Document
              </button>
            </div>
          </div>

          {/* Separate Document Type Filter Pills with live counts */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`px-3 py-1 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
                selectedCategory === 'All'
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#42585e] dark:text-[#b4c6ca] hover:bg-black/[0.08]'
              }`}
            >
              All Types ({clientScopedDocs.length})
            </button>
            {CATEGORIES.map((cat) => {
              const count = categoryCounts.get(cat) || 0;
              if (count === 0 && selectedCategory !== cat) return null;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-full text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#42585e] dark:text-[#b4c6ca] hover:bg-black/[0.08]'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>

          {/* Grouped Document Type Sections */}
          {groupedByCategory.length === 0 ? (
            <div className="glass-inner rounded-[20px] p-10 flex flex-col items-center justify-center text-center gap-3">
              <FolderOpen className="w-8 h-8 text-[#2A9D8F] dark:text-[#45D1C2]" />
              <div>
              <div className="text-[15px] font-semibold text-[#111e22] dark:text-white">
                {query.trim() || selectedCategory !== 'All'
                  ? 'No matching documents'
                  : 'No documents here yet'}
              </div>
              <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5">
                {query.trim() || selectedCategory !== 'All'
                  ? 'Try clearing your search or category filter.'
                  : `Add an agreement, contract, proposal, or invoice inside ${selectedClient === 'All' ? 'any client folder' : selectedClient}.`}
              </p>
            </div>
            <div className="flex items-center gap-2 mt-1">
              {(query.trim() || selectedCategory !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSelectedCategory('All');
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-black/[0.06] dark:bg-white/10 text-[#111e22] dark:text-white text-[13px] font-semibold cursor-pointer"
                >
                  Clear filters
                </button>
              )}
              <button
                type="button"
                onClick={() => openUploadModal()}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Add first document
              </button>
            </div>
          </div>
          ) : (
            <div className="flex flex-col gap-4">
              {groupedByCategory.map(([cat, items]) => (
                <div key={cat} className="glass-inner rounded-[20px] p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-black/[0.06] dark:border-white/[0.08]">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${CATEGORY_BADGE_STYLES[cat]}`}
                      >
                        {cat}
                      </span>
                      <span className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7] tabular-nums">
                        {items.length} {items.length === 1 ? 'file' : 'files'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openUploadModal(undefined, cat)}
                      className="text-[12px] font-semibold text-[#0F766E] dark:text-[#45D1C2] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      + Add {cat.replace(/s$/, '')}
                    </button>
                  </div>

                  <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                    {items.map((doc) => (
                      <div
                        key={doc.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-[10px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center shrink-0 mt-0.5">
                            <FileText className="w-4 h-4 text-[#0F766E] dark:text-[#45D1C2]" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold text-[#111e22] dark:text-white truncate">
                              {doc.title}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#5e7379] dark:text-[#9cb2b7] mt-0.5 tabular-nums">
                              {selectedClient === 'All' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedClient(doc.client);
                                    setSelectedCategory('All');
                                  }}
                                  className="font-medium text-[#0F766E] dark:text-[#45D1C2] hover:underline cursor-pointer"
                                >
                                  {doc.client}
                                </button>
                              )}
                              {selectedClient === 'All' && <span>·</span>}
                              <span className="font-mono">{doc.currentVersion}</span>
                              <span>·</span>
                              <span>{doc.size}</span>
                              <span>·</span>
                              <span>{doc.updated}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0 pl-11 sm:pl-0">
                          {doc.fileUrl ? (
                            <a
                              href={doc.fileUrl}
                              download={doc.fileName || doc.title}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E6F4F2] dark:bg-[#0F3130] hover:opacity-85 text-[12px] font-semibold text-[#0F766E] dark:text-[#45D1C2] cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download
                            </a>
                          ) : (
                            <label
                              title="Upload PDF/document copy"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E6F4F2] dark:bg-[#0F3130] hover:opacity-85 text-[12px] font-semibold text-[#0F766E] dark:text-[#45D1C2] cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              Upload PDF
                              <input
                                type="file"
                                className="sr-only"
                                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                                onChange={(e) => handleUploadNewVersion(doc.id, e)}
                              />
                            </label>
                          )}
                          <label
                            title="Upload new version"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#42585e] dark:text-[#b4c6ca] hover:bg-black/[0.06] dark:hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <input
                              type="file"
                              className="sr-only"
                              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                              onChange={(e) => handleUploadNewVersion(doc.id, e)}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setHistoryDoc(doc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-black/[0.05] dark:bg-white/10 hover:bg-black/[0.09] text-[12px] font-semibold text-[#111e22] dark:text-white cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5" />
                            {doc.versions.length}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDoc(doc.id, doc.title)}
                            aria-label={`Remove ${doc.title}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5e7379] hover:text-[#B45309] hover:bg-[#FEF3DF] dark:hover:bg-[#2E200C] dark:hover:text-[#F6B95E] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Add / Upload Document Modal (choose Client + Document Type explicitly) */}
      {uploadOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setUploadOpen(false)}
        >
          <form
            onSubmit={handleSubmitUpload}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[24px] bg-white/95 dark:bg-[#142228]/95 border border-white dark:border-white/10 shadow-2xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[17px] font-semibold text-[#111e22] dark:text-white">
                  Add document
                </h3>
                <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                  Assign it to a specific client folder and document type.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close upload dialog"
                onClick={() => setUploadOpen(false)}
                className="cursor-pointer"
              >
                <X className="w-4 h-4 text-[#5b7177]" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="block text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                  Client / Folder
                </label>
                <ThemedSelect
                  value={uploadClient}
                  onChange={setUploadClient}
                  ariaLabel="Client or folder"
                  options={allFolderOptions.map((c) => ({ value: c, label: c }))}
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                  Document type
                </label>
                <ThemedSelect<DocCategory>
                  value={uploadCategory}
                  onChange={setUploadCategory}
                  ariaLabel="Document type"
                  options={CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                  Document title
                </label>
                <input
                  type="text"
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="e.g. Phase 2 AI Workflow SOW"
                  className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                  Upload file (PDF, DOCX, image)
                </label>
                <label className="flex items-center justify-center gap-2 h-10 px-3 rounded-xl border border-dashed border-[#2A9D8F]/60 bg-[#E6F4F2]/50 dark:bg-[#0F3130]/40 text-[12.5px] font-medium text-[#0F766E] dark:text-[#45D1C2] cursor-pointer hover:opacity-90">
                  <Upload className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {uploadFileName ? `${uploadFileName} (${uploadFileSize})` : 'Choose file to upload'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                    className="sr-only"
                    onChange={handleFilePick}
                  />
                </label>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                  Note (optional)
                </label>
                <input
                  type="text"
                  value={uploadNote}
                  onChange={(e) => setUploadNote(e.target.value)}
                  placeholder="Initial signed copy, renewal terms..."
                  className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 h-9 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium cursor-pointer"
              >
                Save Document
              </button>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="px-4 h-9 rounded-xl bg-black/[0.05] dark:bg-white/10 text-[13px] font-semibold text-[#111e22] dark:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Client Folder Modal */}
      {newFolderOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setNewFolderOpen(false)}
        >
          <form
            onSubmit={handleCreateClientFolder}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] bg-white/95 dark:bg-[#142228]/95 border border-white dark:border-white/10 shadow-2xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[17px] font-semibold text-[#111e22] dark:text-white">
                  New client folder
                </h3>
                <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                  Keep agreements, SOWs, and invoices separate.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close new folder dialog"
                onClick={() => setNewFolderOpen(false)}
                className="cursor-pointer"
              >
                <X className="w-4 h-4 text-[#5b7177]" />
              </button>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">
                Client name
              </label>
              <input
                type="text"
                autoFocus
                required
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="e.g. Orion Labs"
                className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 h-9 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[13px] font-medium cursor-pointer"
              >
                Create Folder
              </button>
              <button
                type="button"
                onClick={() => setNewFolderOpen(false)}
                className="px-4 h-9 rounded-xl bg-black/[0.05] dark:bg-white/10 text-[13px] font-semibold text-[#111e22] dark:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Version History Modal */}
      {historyDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setHistoryDoc(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[24px] bg-white/95 dark:bg-[#142228]/95 border border-white dark:border-white/10 shadow-2xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[17px] font-semibold text-[#111e22] dark:text-white">
                  Version history
                </h3>
                <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                  {historyDoc.client} · {historyDoc.title}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close version history"
                onClick={() => setHistoryDoc(null)}
                className="cursor-pointer"
              >
                <X className="w-4 h-4 text-[#5b7177]" />
              </button>
            </div>
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
              {historyDoc.versions.map((v) => (
                <div key={v.version} className="py-3 text-[13px]">
                  <div className="flex justify-between">
                    <span className="font-mono font-semibold text-[#0F766E] dark:text-[#45D1C2]">
                      {v.version}
                    </span>
                    <span className="text-[11.5px] tabular-nums text-[#6d8288]">{v.date}</span>
                  </div>
                  <p className="text-[#111e22] dark:text-white mt-0.5">{v.note}</p>
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <span className="text-[11px] text-[#6d8288]">By {v.author}</span>
                    {v.fileUrl && (
                      <a
                        href={v.fileUrl}
                        download={v.fileName || `${historyDoc.title}-${v.version}`}
                        className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#0F766E] dark:text-[#45D1C2] hover:underline"
                      >
                        <Download className="w-3 h-3" />
                        Download
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
