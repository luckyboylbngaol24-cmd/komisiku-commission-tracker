import { BarChart3, Clock, LayoutGrid, Settings } from 'lucide-react';
import type { AppTab } from '../../types/transaction';

interface BottomTabBarProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
}

const TABS: Array<{
  id: AppTab;
  label: string;
  icon: typeof LayoutGrid;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'history', label: 'Riwayat', icon: Clock },
  { id: 'reports', label: 'Laporan', icon: BarChart3 },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

export function BottomTabBar({ activeTab, onChangeTab }: BottomTabBarProps) {
  return (
    <nav
      aria-label="Navigasi Utama"
      className="ios-glass safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-black/[0.08] dark:border-white/[0.1]"
    >
      <div className="mx-auto grid max-w-[460px] grid-cols-4 px-2 pt-1.5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`nav-tab-${tab.id}`}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={[
                'group flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 transition-colors select-none',
                isActive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-500 hover:text-slate-800 dark:text-[#8E8E93] dark:hover:text-white',
              ].join(' ')}
            >
              <Icon
                className="h-[22px] w-[22px] transition-transform duration-150 group-active:scale-90"
                strokeWidth={isActive ? 2.3 : 1.85}
              />
              <span
                className={[
                  'text-[10.5px] leading-tight tracking-[0.01em]',
                  isActive ? 'font-semibold' : 'font-medium',
                ].join(' ')}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
