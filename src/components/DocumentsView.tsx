import React, { useMemo, useState } from 'react';
import { FileText, Search, Upload, History, X, CheckCircle2 } from 'lucide-react';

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
}

interface DocRecord {
  id: string;
  title: string;
  category: DocCategory;
  entity: string;
  updated: string;
  size: string;
  currentVersion: string;
  versions: DocVersion[];
}

const CATEGORIES: DocCategory[] = [
  'Client Agreements',
  'Contracts',
  'Proposals',
  'Invoices',
  'Receipts',
  'Purchase Orders',
  'Company Documents',
];

const INITIAL_DOCS: DocRecord[] = [
  {
    id: 'doc-1',
    title: 'Kestrel Dynamics — Multi-Agent Automation MSA 2026',
    category: 'Client Agreements',
    entity: 'Kestrel Dynamics',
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
    title: 'Slate Systems — Multi-Agent Workflow Proposal',
    category: 'Proposals',
    entity: 'Slate Systems',
    updated: '2026-12-17',
    size: '940 KB',
    currentVersion: 'v1.3',
    versions: [
      { version: 'v1.3', date: '2026-12-17', author: 'Ananya Rao', note: 'Added RAG eval rubric & tiered SLA pricing table' },
      { version: 'v1.0', date: '2026-12-11', author: 'Ananya Rao', note: 'Initial technical scope sent for review' },
    ],
  },
  {
    id: 'doc-3',
    title: 'INV-2044 — Aether Retail Group (AI Support Agent)',
    category: 'Invoices',
    entity: 'Aether Retail Group',
    updated: '2026-12-13',
    size: '220 KB',
    currentVersion: 'v1.0',
    versions: [
      { version: 'v1.0', date: '2026-12-13', author: 'Billing System', note: 'Issued Net 15 GST tax invoice' },
    ],
  },
  {
    id: 'doc-4',
    title: 'AWS India & OpenAI — Dec 2026 Compute & Token Receipt',
    category: 'Receipts',
    entity: 'AWS India Pvt Ltd',
    updated: '2026-12-23',
    size: '310 KB',
    currentVersion: 'v1.0',
    versions: [
      { version: 'v1.0', date: '2026-12-23', author: 'Finance Ops', note: 'Paid via corporate card ••4829' },
    ],
  },
  {
    id: 'doc-5',
    title: 'PO-2026-019 — Mac Studio Dev Node & Test Displays',
    category: 'Purchase Orders',
    entity: 'Imagine Business India',
    updated: '2026-12-08',
    size: '185 KB',
    currentVersion: 'v1.1',
    versions: [
      { version: 'v1.1', date: '2026-12-08', author: 'Vikram Menon', note: 'Approved final GST breakup for local LLM eval rig' },
    ],
  },
  {
    id: 'doc-6',
    title: 'Reditus Labs — Incorporation, Security & GST Pack',
    category: 'Company Documents',
    entity: 'Reditus Labs',
    updated: '2026-11-28',
    size: '3.4 MB',
    currentVersion: 'v3.0',
    versions: [
      { version: 'v3.0', date: '2026-11-28', author: 'Rahul Balaskandan', note: 'Added SOC2 readiness & revised Bengaluru address' },
    ],
  },
  {
    id: 'doc-7',
    title: 'Northstar Logistics — Dispatch API SOW Addendum',
    category: 'Contracts',
    entity: 'Northstar Logistics',
    updated: '2026-11-04',
    size: '780 KB',
    currentVersion: 'v1.2',
    versions: [
      { version: 'v1.2', date: '2026-11-04', author: 'Vikram Menon', note: 'Extended Redis retry & webhook milestone to Jan 2027' },
    ],
  },
];

export const DocumentsView: React.FC = () => {
  const [docs, setDocs] = useState<DocRecord[]>(INITIAL_DOCS);
  const [category, setCategory] = useState<'All' | DocCategory>('All');
  const [query, setQuery] = useState('');
  const [selectedDoc, setSelectedDoc] = useState<DocRecord | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return docs.filter((d) => {
      if (category !== 'All' && d.category !== category) return false;
      if (!q) return true;
      return d.title.toLowerCase().includes(q) || d.entity.toLowerCase().includes(q);
    });
  }, [docs, category, query]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const newDoc: DocRecord = {
      id: `doc-${Date.now()}`,
      title: file.name,
      category: category === 'All' ? 'Company Documents' : category,
      entity: 'Reditus Labs',
      updated: new Date().toISOString().slice(0, 10),
      size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      currentVersion: 'v1.0',
      versions: [
        { version: 'v1.0', date: new Date().toISOString().slice(0, 10), author: 'Rahul Balaskandan', note: 'Uploaded document' },
      ],
    };
    setDocs((prev) => [newDoc, ...prev]);
    setNotice(`Added "${file.name}" to ${newDoc.category}.`);
    window.setTimeout(() => setNotice(null), 3000);
    e.target.value = '';
  };

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <div role="status" className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0F766E] text-white text-[13px] font-medium shadow-md">
          <CheckCircle2 className="w-4 h-4" />
          {notice}
        </div>
      )}

      <section className="glass-surface rounded-[24px] p-5 lg:p-6 flex flex-col gap-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-[#63787e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search agreements, invoices, receipts..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-white/80 dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/10 text-[13px] text-[#111e22] dark:text-white"
            />
          </div>
          <label className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0c605a] text-white text-[13px] font-semibold cursor-pointer whitespace-nowrap">
            <Upload className="w-4 h-4" />
            Upload Document
            <input type="file" className="sr-only" onChange={handleUpload} />
          </label>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {(['All', ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded-full text-[12px] font-semibold cursor-pointer ${
                category === cat
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#42585e] dark:text-[#b4c6ca]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="glass-subcard rounded-[20px] p-5 overflow-x-auto reditus-scroll">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] text-[#60757b]">
                <th className="pb-3 font-medium">Document</th>
                <th className="pb-3 font-medium">Category</th>
                <th className="pb-3 font-medium">Entity</th>
                <th className="pb-3 font-medium">Version</th>
                <th className="pb-3 font-medium">Updated</th>
                <th className="pb-3 font-medium text-right">History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
              {filtered.map((doc) => (
                <tr key={doc.id} className="hover:bg-white/35 dark:hover:bg-white/[0.04]">
                  <td className="py-3.5 pr-3">
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-[#0F766E] shrink-0" />
                      <div>
                        <div className="font-semibold text-[#111e22] dark:text-white">{doc.title}</div>
                        <div className="text-[11px] text-[#6d8288]">{doc.size}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 pr-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#e6f4f2] text-[#0F766E] dark:bg-[#0F766E]/25 dark:text-[#7ccfd5]">
                      {doc.category}
                    </span>
                  </td>
                  <td className="py-3.5 pr-3 text-[#52686e] dark:text-[#b4c6ca]">{doc.entity}</td>
                  <td className="py-3.5 pr-3 font-mono text-[12px] text-[#111e22] dark:text-white">
                    {doc.currentVersion}
                  </td>
                  <td className="py-3.5 pr-3 tabular-nums text-[#52686e] dark:text-[#b4c6ca]">{doc.updated}</td>
                  <td className="py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedDoc(doc)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/[0.05] dark:bg-white/10 text-[12px] font-semibold text-[#111e22] dark:text-white cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5" />
                      Versions ({doc.versions.length})
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {selectedDoc && (
        <div className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelectedDoc(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-[24px] bg-white/95 dark:bg-[#142228]/95 border border-white dark:border-white/10 shadow-2xl p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[17px] font-semibold text-[#111e22] dark:text-white">Version history</h3>
                <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">{selectedDoc.title}</p>
              </div>
              <button type="button" onClick={() => setSelectedDoc(null)} className="cursor-pointer"><X className="w-4 h-4 text-[#5b7177]" /></button>
            </div>
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
              {selectedDoc.versions.map((v) => (
                <div key={v.version} className="py-3 text-[13px]">
                  <div className="flex justify-between">
                    <span className="font-mono font-semibold text-[#0F766E] dark:text-[#7ccfd5]">{v.version}</span>
                    <span className="text-[11.5px] tabular-nums text-[#6d8288]">{v.date}</span>
                  </div>
                  <p className="text-[#111e22] dark:text-white mt-0.5">{v.note}</p>
                  <span className="text-[11px] text-[#6d8288]">By {v.author}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
