import React, { useState } from 'react';
import { CheckCircle2, Database, ShieldCheck, Plug, Bell } from 'lucide-react';
import { UiThemeMode } from './SilkBackground';

interface SettingsViewProps {
  themeMode: UiThemeMode;
  darkMode: boolean;
  onSelectTheme: (mode: UiThemeMode) => void;
}

type SettingsTab = 'company' | 'team' | 'finance' | 'notifications' | 'integrations' | 'audit';

const SUB_TABS: { id: SettingsTab; label: string }[] = [
  { id: 'company', label: 'Company & Branding' },
  { id: 'team', label: 'Users & Permissions' },
  { id: 'finance', label: 'Accounting & Equity' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'integrations', label: 'Integrations & Backups' },
  { id: 'audit', label: 'Audit Logs' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  themeMode,
  darkMode,
  onSelectTheme,
}) => {
  const [subTab, setSubTab] = useState<SettingsTab>('company');
  const [companyName, setCompanyName] = useState('Reditus Labs Pvt Ltd');
  const [gstin, setGstin] = useState('29AABCR8842M1Z6');
  const [fyStart, setFyStart] = useState('April 1 – March 31 (India FY)');
  const [invoicePrefix, setInvoicePrefix] = useState('INV-');
  const [defaultGst, setDefaultGst] = useState('18');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [notifs, setNotifs] = useState({
    overdueInvoices: true,
    paymentReceived: true,
    expenseApprovals: true,
    weeklyDigest: false,
    renewalAlerts: true,
  });

  const [integrations, setIntegrations] = useState([
    { id: 'i1', name: 'Razorpay Payment Gateway', desc: 'Auto-sync UPI, SaaS & card collections', connected: true },
    { id: 'i2', name: 'GitHub & Linear Sync', desc: 'Track engineering sprints & billable tasks', connected: true },
    { id: 'i3', name: 'OpenAI & AWS Billing Feed', desc: 'Import token & compute cost for client recovery', connected: true },
    { id: 'i4', name: 'HDFC Corporate Bank Feed', desc: 'Daily statement import for reconciliation', connected: true },
    { id: 'i5', name: 'Slack & WhatsApp Alerts', desc: 'Instant approval, deploy & overdue reminders', connected: true },
  ]);

  const [equity, setEquity] = useState([
    { id: 'p1', name: 'Rahul Balaskandan', pct: 45 },
    { id: 'p2', name: 'Ananya Rao', pct: 30 },
    { id: 'p3', name: 'Vikram Menon', pct: 25 },
  ]);

  const [backups, setBackups] = useState([
    { id: 'b1', timestamp: '2026-12-25 02:00 IST', size: '48.2 MB', status: 'Completed' },
    { id: 'b2', timestamp: '2026-12-24 02:00 IST', size: '47.9 MB', status: 'Completed' },
  ]);

  const flash = (msg: string) => {
    setSavedMsg(msg);
    window.setTimeout(() => setSavedMsg(null), 2800);
  };

  const activeTheme = darkMode ? 'reditus-dark' : themeMode;

  return (
    <div className="flex flex-col gap-5">
      {savedMsg && (
        <div role="status" className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0F766E] text-white text-[13px] font-medium shadow-md">
          <CheckCircle2 className="w-4 h-4" />
          {savedMsg}
        </div>
      )}

      <section className="glass-surface rounded-[24px] p-5 lg:p-6 flex flex-col gap-5">
        <div className="overflow-x-auto reditus-scroll border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-black/[0.04] dark:bg-white/[0.06]">
            {SUB_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  subTab === t.id
                    ? 'bg-[#0F766E] text-white shadow-sm'
                    : 'text-[#42585e] dark:text-[#b4c6ca]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {subTab === 'company' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-3">
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                Company profile & branding
              </h3>
              <div>
                <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">Legal Entity Name</label>
                <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">GSTIN</label>
                <input value={gstin} onChange={(e) => setGstin(e.target.value)} className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] font-mono text-[#111e22] dark:text-white" />
              </div>
              <button type="button" onClick={() => flash('Company profile saved.')} className="self-start h-9 px-4 rounded-xl bg-[#0F766E] text-white text-[13px] font-semibold cursor-pointer mt-1">
                Save Profile
              </button>
            </div>

            <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-3">
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">Workspace theme</h3>
              <p className="text-[12.5px] text-[#5e7379] dark:text-[#9cb2b7]">
                Choose the ambient backdrop and surface mode across all Reditus Labs pages.
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    { id: 'reditus-silk', label: 'Reditus Silk' },
                    { id: 'reditus-dark', label: 'Reditus Obsidian' },
                    { id: 'neutral-surface', label: 'Neutral #EEF3F2' },
                    { id: 'crisp-pearl', label: 'Crisp Pearl' },
                  ] as { id: UiThemeMode; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectTheme(opt.id)}
                    className={`h-11 rounded-xl text-[13px] font-semibold cursor-pointer transition-colors ${
                      activeTheme === opt.id
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-black/[0.05] dark:bg-white/[0.08] text-[#111e22] dark:text-white hover:bg-black/[0.09]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {subTab === 'team' && (
          <div className="glass-subcard rounded-[20px] p-5 overflow-x-auto">
            <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white mb-3">
              User accounts & role-based permissions
            </h3>
            <table className="w-full text-left border-collapse text-[13px] min-w-[540px]">
              <thead>
                <tr className="border-b border-black/[0.07] dark:border-white/[0.08] text-[12px] text-[#60757b]">
                  <th className="pb-2.5 font-medium">User</th>
                  <th className="pb-2.5 font-medium">Role</th>
                  <th className="pb-2.5 font-medium">Access Scope</th>
                  <th className="pb-2.5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {[
                  { name: 'Rahul Balaskandan', email: 'rahul@redituslabs.in', role: 'Super Admin', scope: 'Full workspace, equity & audit' },
                  { name: 'Ananya Rao', email: 'ananya@redituslabs.in', role: 'Partner', scope: 'Sales, clients, projects & billing' },
                  { name: 'Vikram Menon', email: 'vikram@redituslabs.in', role: 'Partner', scope: 'Operations, infra & approvals' },
                  { name: 'Meera Iyer', email: 'meera@redituslabs.in', role: 'Account Manager', scope: 'CRM, clients & invoices' },
                ].map((u) => (
                  <tr key={u.email}>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-[#111e22] dark:text-white">{u.name}</div>
                      <div className="text-[11.5px] text-[#6d8288]">{u.email}</div>
                    </td>
                    <td className="py-3 pr-3 font-medium text-[#0F766E] dark:text-[#7ccfd5]">{u.role}</td>
                    <td className="py-3 pr-3 text-[#52686e] dark:text-[#b4c6ca]">{u.scope}</td>
                    <td className="py-3 text-right">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]">Active</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'finance' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-3">
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                Accounting, financial year & invoice template
              </h3>
              <div>
                <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">Financial Year</label>
                <select value={fyStart} onChange={(e) => setFyStart(e.target.value)} className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white">
                  <option value="April 1 – March 31 (India FY)">April 1 – March 31 (India FY)</option>
                  <option value="January 1 – December 31">January 1 – December 31</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">Invoice Prefix</label>
                  <input value={invoicePrefix} onChange={(e) => setInvoicePrefix(e.target.value)} className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white" />
                </div>
                <div>
                  <label className="block text-[11.5px] font-medium text-[#52686e] dark:text-[#a8bcc0] mb-1">Default GST (%)</label>
                  <input type="number" value={defaultGst} onChange={(e) => setDefaultGst(e.target.value)} className="w-full h-9 px-3 rounded-xl bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] tabular-nums text-[#111e22] dark:text-white" />
                </div>
              </div>
              <button type="button" onClick={() => flash('Accounting & invoice defaults updated.')} className="self-start h-9 px-4 rounded-xl bg-[#0F766E] text-white text-[13px] font-semibold cursor-pointer">
                Save Configuration
              </button>
            </div>

            <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-3">
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                Partner equity configuration
              </h3>
              <div className="flex flex-col gap-2.5">
                {equity.map((eq) => (
                  <div key={eq.id} className="flex items-center justify-between gap-3">
                    <span className="text-[13.5px] font-medium text-[#111e22] dark:text-white">{eq.name}</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={eq.pct}
                        onChange={(e) =>
                          setEquity((prev) =>
                            prev.map((row) =>
                              row.id === eq.id ? { ...row, pct: Number(e.target.value) || 0 } : row
                            )
                          )
                        }
                        className="w-20 h-8 px-2 rounded-lg bg-white/85 dark:bg-white/[0.08] border border-black/10 dark:border-white/15 text-[13px] text-right tabular-nums text-[#111e22] dark:text-white"
                      />
                      <span className="text-[13px] text-[#6d8288]">%</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-[12px] font-semibold pt-2 border-t border-black/[0.06] dark:border-white/[0.08] flex justify-between">
                <span className="text-[#5e7379]">Total equity allocated</span>
                <span className={equity.reduce((s, e) => s + e.pct, 0) === 100 ? 'text-[#0F766E]' : 'text-[#B45309]'}>
                  {equity.reduce((s, e) => s + e.pct, 0)}%
                </span>
              </div>
            </div>
          </div>
        )}

        {subTab === 'notifications' && (
          <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-1 max-w-xl">
            <div className="flex items-center gap-2 mb-2">
              <Bell className="w-4 h-4 text-[#0F766E]" />
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">Notification preferences</h3>
            </div>
            {(
              [
                { key: 'overdueInvoices', label: 'Overdue invoice alerts' },
                { key: 'paymentReceived', label: 'Incoming payment confirmations' },
                { key: 'expenseApprovals', label: 'Expense & reimbursement approvals' },
                { key: 'renewalAlerts', label: 'Client & infra renewal reminders' },
                { key: 'weeklyDigest', label: 'Weekly executive PDF digest' },
              ] as const
            ).map((item) => (
              <div key={item.key} className="flex items-center justify-between py-3 border-b last:border-0 border-black/[0.05] dark:border-white/[0.07]">
                <span className="text-[13.5px] font-medium text-[#111e22] dark:text-white">{item.label}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifs[item.key]}
                  onClick={() => setNotifs((n) => ({ ...n, [item.key]: !n[item.key] }))}
                  className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                    notifs[item.key] ? 'bg-[#0F766E]' : 'bg-black/15 dark:bg-white/20'
                  }`}
                >
                  <span className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${notifs[item.key] ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
            ))}
          </div>
        )}

        {subTab === 'integrations' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Plug className="w-4 h-4 text-[#0F766E]" />
                <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">Connected integrations</h3>
              </div>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {integrations.map((intg) => (
                  <div key={intg.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-[13.5px] text-[#111e22] dark:text-white">{intg.name}</div>
                      <div className="text-[12px] text-[#5e7379] dark:text-[#9cb2b7]">{intg.desc}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setIntegrations((prev) =>
                          prev.map((row) =>
                            row.id === intg.id ? { ...row, connected: !row.connected } : row
                          )
                        )
                      }
                      className={`px-3 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer ${
                        intg.connected
                          ? 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]'
                          : 'bg-black/[0.06] dark:bg-white/10 text-[#42585e] dark:text-[#b4c6ca]'
                      }`}
                    >
                      {intg.connected ? 'Connected' : 'Connect'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-subcard rounded-[20px] p-5 flex flex-col gap-3 h-fit">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#0F766E]" />
                  <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">Database backups</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' IST';
                    setBackups((prev) => [{ id: `bk-${Date.now()}`, timestamp: now, size: '48.4 MB', status: 'Completed' }, ...prev]);
                    flash('Snapshot backup completed.');
                  }}
                  className="h-8 px-3 rounded-lg bg-[#0F766E] text-white text-[12px] font-semibold cursor-pointer"
                >
                  Run Backup
                </button>
              </div>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
                {backups.map((b) => (
                  <div key={b.id} className="py-2.5 flex justify-between">
                    <span className="tabular-nums text-[#111e22] dark:text-white">{b.timestamp}</span>
                    <span className="text-[#0F766E] dark:text-[#45D1C2] font-semibold">{b.size} · {b.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {subTab === 'audit' && (
          <div className="glass-subcard rounded-[20px] p-5">
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
              <h3 className="text-[16px] font-semibold text-[#111e22] dark:text-white">
                Activity & audit logs
              </h3>
            </div>
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[13px]">
              {[
                { ts: '2026-12-25 11:42 IST', actor: 'Rahul Balaskandan', action: 'Updated AI Support Agent SOW & INV-2046 template' },
                { ts: '2026-12-24 18:15 IST', actor: 'Ananya Rao', action: 'Approved payment NEFT261223984102 (Aether Retail)' },
                { ts: '2026-12-23 14:08 IST', actor: 'Vikram Menon', action: 'Marked Q2 FY26 accounting period closed' },
                { ts: '2026-12-22 09:30 IST', actor: 'Meera Iyer', action: 'Uploaded countersigned Nova Creative dev retainer MSA' },
              ].map((l) => (
                <div key={l.ts} className="py-3 flex flex-wrap justify-between gap-2">
                  <div>
                    <span className="font-semibold text-[#111e22] dark:text-white">{l.actor}</span>
                    <span className="text-[#52686e] dark:text-[#b4c6ca] ml-2">{l.action}</span>
                  </div>
                  <span className="text-[11.5px] tabular-nums text-[#6d8288]">{l.ts}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
