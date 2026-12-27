import React from 'react';
import {
  Home,
  BarChart3,
  CalendarClock,
  Target,
  Users,
  FolderKanban,
  FolderOpen,
  FileText,
  Receipt,
  Cpu,
  UsersRound,
  Settings,
  PanelLeftClose,
  X,
} from 'lucide-react';
import { NavTab } from '../data/financeData';
import { BrandWordmark } from './BrandMark';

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
    title: 'Command',
    items: [
      { id: 'Dashboard', label: 'Home', icon: Home },
      { id: 'Analytics', label: 'Performance', icon: BarChart3 },
      { id: 'Forecast', label: 'Forecast', icon: CalendarClock },
    ],
  },
  {
    title: 'Growth',
    items: [
      { id: 'Sales', label: 'Pipeline', icon: Target },
      { id: 'Clients', label: 'Clients', icon: Users },
    ],
  },
  {
    title: 'Delivery',
    items: [
      { id: 'Projects', label: 'Projects', icon: FolderKanban },
      { id: 'Documents', label: 'Documents', icon: FolderOpen },
    ],
  },
  {
    title: 'Finance',
    items: [
      { id: 'Invoices', label: 'Billing', icon: FileText },
      { id: 'Expenses', label: 'Expenses', icon: Receipt },
      { id: 'Infra', label: 'Infrastructure', icon: Cpu },
    ],
  },
  {
    title: 'Company',
    items: [
      { id: 'Partners', label: 'Founders', icon: UsersRound },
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
    <nav aria-label="Workspace navigation" className="flex flex-col gap-4 pb-2">
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className="flex flex-col gap-1">
          <div className="px-3 pb-0.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#647178] dark:text-[#93A6B0]">
            {group.title}
          </div>
          <div className="flex flex-col gap-0.5">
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
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-full text-[13px] font-medium transition-all duration-150 whitespace-nowrap text-left cursor-pointer ${
                    isActive
                      ? 'bg-[#0F766E] text-white shadow-[0_6px_16px_-6px_rgba(15,118,110,0.55)]'
                      : 'text-[#3F3F46] dark:text-[#B4C3CB] hover:bg-white/75 dark:hover:bg-white/[0.06] hover:text-[#171B1E] dark:hover:text-[#EEF3F5]'
                  }`}
                >
                  <Icon
                    className={`w-[16px] h-[16px] shrink-0 ${
                      isActive ? 'text-white' : 'text-[#647178] dark:text-[#93A6B0]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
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
            ? 'w-[252px] xl:w-[260px] opacity-100 mr-5 xl:mr-6'
            : 'w-0 opacity-0 pointer-events-none mr-0'
        }`}
        aria-hidden={!desktopOpen}
      >
        <aside className="rl-sidebar-enter w-[252px] xl:w-[260px] glass-panel rounded-[22px] max-h-[calc(100vh-2.5rem)] flex flex-col overflow-hidden">
          {/* Pinned brand header + close button */}
          <div className="flex items-center justify-between gap-2.5 px-4 pt-4 pb-3.5 shrink-0 border-b border-white/70 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => onSelect('Dashboard')}
              aria-label="ReditusLabs Dashboard"
              className="inline-flex items-center min-w-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/40 rounded-lg transition-opacity duration-150 hover:opacity-85"
            >
              <BrandWordmark className="h-[36px] xl:h-[38px] w-auto max-w-full" />
            </button>
            <button
              type="button"
              onClick={onToggleDesktop}
              aria-label="Close sidebar"
              title="Close sidebar"
              className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[#52525B] dark:text-[#93A6B0] hover:bg-white hover:text-[#171B1E] dark:hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          {/* Independently scrollable nav container inset from rounded border */}
          <div className="flex-1 min-h-0 overflow-y-auto reditus-scroll px-3 pt-4 pb-4">
            {renderGroups(false)}
          </div>
        </aside>
      </div>

      {/* Mobile / Tablet slide-over navigation drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#18181B]/25 dark:bg-black/50 backdrop-blur-[4px] flex"
          onClick={onCloseMobile}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-[300px] max-w-[88vw] h-full glass-panel rounded-r-[22px] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-4 shrink-0 border-b border-white/70 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  onSelect('Dashboard');
                  onCloseMobile();
                }}
                aria-label="ReditusLabs Dashboard"
                className="inline-flex items-center min-w-0 cursor-pointer focus-visible:outline-none rounded-lg transition-opacity duration-150 hover:opacity-85"
              >
                <BrandWordmark className="h-[40px] w-auto max-w-full" />
              </button>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={onCloseMobile}
                className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[#52525B] dark:text-[#B4C3CB] hover:bg-white hover:text-[#171B1E] dark:hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto reditus-scroll px-3 pt-4 pb-6">
              {renderGroups(true)}
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
