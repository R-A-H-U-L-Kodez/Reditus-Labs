import React from 'react';
import {
  LayoutGrid,
  TrendingUp,
  Calculator,
  FileText,
  Wallet,
  Receipt,
  BarChart2,
  Users,
  Handshake,
  FolderKanban,
  Server,
  Folder,
  UsersRound,
  PieChart,
  Settings,
  PanelLeftClose,
  X,
} from 'lucide-react';
import { NavTab } from '../data/financeData';
import { BrandMark } from './BrandMark';

interface NavEntry {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  title: string;
  items: NavEntry[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Workspace',
    items: [
      { id: 'Dashboard', label: 'Overview', icon: LayoutGrid },
      { id: 'Analytics', label: 'Analytics', icon: TrendingUp },
    ],
  },
  {
    title: 'Finance',
    items: [
      { id: 'Accounting', label: 'Accounting', icon: Calculator },
      { id: 'Invoices', label: 'Invoices', icon: FileText },
      { id: 'Payments', label: 'Payments', icon: Wallet },
      { id: 'Expenses', label: 'Expenses', icon: Receipt },
    ],
  },
  {
    title: 'Sales',
    items: [
      { id: 'Sales', label: 'CRM', icon: BarChart2 },
      { id: 'Clients', label: 'Clients', icon: Users },
      { id: 'Proposals', label: 'Proposals', icon: Handshake },
    ],
  },
  {
    title: 'Operations',
    items: [
      { id: 'Projects', label: 'Projects', icon: FolderKanban },
      { id: 'Infra', label: 'Infrastructure', icon: Server },
      { id: 'Documents', label: 'Documents', icon: Folder },
    ],
  },
  {
    title: 'Management',
    items: [
      { id: 'Partners', label: 'Partners', icon: UsersRound },
      { id: 'Reports', label: 'Reports', icon: PieChart },
      { id: 'Settings', label: 'Settings', icon: Settings },
    ],
  },
];

interface GroupedNavBarProps {
  activeTab: NavTab;
  onSelect: (tab: NavTab) => void;
  desktopOpen: boolean;
  onToggleDesktop: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

/**
 * Collapsible grouped pill navigation with pinned header and cleanly inset scroll area
 * so scrollbars never clip rounded glass corners.
 */
export const GroupedNavBar: React.FC<GroupedNavBarProps> = ({
  activeTab,
  onSelect,
  desktopOpen,
  onToggleDesktop,
  mobileOpen,
  onCloseMobile,
}) => {
  const renderGroups = (closeDrawerOnSelect: boolean) => (
    <nav aria-label="Workspace navigation" className="flex flex-col gap-5 pb-2">
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className="flex flex-col gap-2">
          <div className="px-1.5 text-[11.5px] font-medium tracking-[0.01em] text-[#5e7379] dark:text-[#93a6b0]">
            {group.title}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item.id);
                    if (closeDrawerOnSelect) onCloseMobile();
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[13px] font-medium transition-all duration-150 whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#0F766E] text-white shadow-[0_6px_16px_-6px_rgba(15,118,110,0.6)]'
                      : 'bg-white/65 text-[#1c3036] hover:bg-white dark:bg-[#090d10]/85 dark:text-[#eef3f5] dark:hover:bg-[#152026] border border-black/[0.04] dark:border-white/[0.06]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-white' : 'text-[#42585e] dark:text-[#cbd6dc]'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      {/* Desktop collapsible grouped glass sidebar */}
      <div
        className={`hidden lg:block shrink-0 sticky top-5 self-start transition-[width,opacity,margin] duration-300 ease-out overflow-hidden ${
          desktopOpen
            ? 'w-[264px] xl:w-[276px] opacity-100 mr-5 xl:mr-6'
            : 'w-0 opacity-0 pointer-events-none mr-0'
        }`}
        aria-hidden={!desktopOpen}
      >
        <aside className="w-[264px] xl:w-[276px] glass-surface rounded-[28px] max-h-[calc(100vh-2.5rem)] flex flex-col overflow-hidden">
          {/* Pinned brand header + close button */}
          <div className="flex items-center justify-between gap-2 px-5 pt-5 pb-4 shrink-0 border-b border-black/[0.05] dark:border-white/[0.06]">
            <button
              type="button"
              onClick={() => onSelect('Dashboard')}
              className="inline-flex items-center gap-2.5 text-[#142226] dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none rounded-xl"
            >
              <BrandMark className="w-8 h-8 shrink-0" />
              <span className="text-[20px] font-bold tracking-[-0.03em] leading-none">
                Reditus Labs
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleDesktop}
              aria-label="Close sidebar"
              title="Close sidebar"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#52686e] dark:text-[#9cb2b7] hover:bg-black/[0.06] dark:hover:bg-white/10 hover:text-[#111e22] dark:hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          {/* Independently scrollable nav container inset from rounded border */}
          <div className="flex-1 min-h-0 overflow-y-auto reditus-scroll px-5 pt-4 pb-5">
            {renderGroups(false)}
          </div>
        </aside>
      </div>

      {/* Mobile / Tablet slide-over navigation drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/45 backdrop-blur-sm flex"
          onClick={onCloseMobile}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-[300px] max-w-[88vw] h-full bg-[#eef4f3]/95 dark:bg-[#0d1418]/98 backdrop-blur-xl border-r border-black/10 dark:border-white/10 flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 px-5 pt-5 pb-4 shrink-0 border-b border-black/[0.06] dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  onSelect('Dashboard');
                  onCloseMobile();
                }}
                className="inline-flex items-center gap-2.5 text-[#142226] dark:text-white cursor-pointer"
              >
                <BrandMark className="w-8 h-8 shrink-0" />
                <span className="text-[20px] font-bold tracking-[-0.03em]">Reditus Labs</span>
              </button>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={onCloseMobile}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#52686e] dark:text-[#b4c6ca] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto reditus-scroll px-5 pt-4 pb-6">
              {renderGroups(true)}
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
