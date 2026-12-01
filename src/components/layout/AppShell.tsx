import { Plus, WifiOff } from 'lucide-react';
import type { ReactNode } from 'react';
import type { AppTab } from '../../types/transaction';
import { BottomTabBar } from './BottomTabBar';

interface AppShellProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  onOpenAddModal: () => void;
  isOnline: boolean;
  children: ReactNode;
}

export function AppShell({
  activeTab,
  onChangeTab,
  onOpenAddModal,
  isOnline,
  children,
}: AppShellProps) {
  const showFab = activeTab === 'dashboard' || activeTab === 'history';

  return (
    <div className="min-h-dvh bg-[#F2F2F7] text-slate-900 dark:bg-black dark:text-[#F5F5F7]">
      <div className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col">
        {/* Offline status strip */}
        {!isOnline && (
          <div
            role="status"
            className="safe-top sticky top-0 z-20 flex items-center justify-center gap-2 bg-amber-500/15 px-4 py-2 text-[12px] font-medium text-amber-800 backdrop-blur-md dark:bg-amber-400/15 dark:text-amber-300"
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>Mode Offline · Data tetap tersimpan lokal di perangkat</span>
          </div>
        )}

        {/* Main Scrollable Content */}
        <main
          className={[
            'flex-1 px-4',
            isOnline ? 'safe-top' : 'pt-3',
            showFab ? 'pb-36' : 'pb-24',
          ].join(' ')}
        >
          {children}
        </main>

        {/* Thumb-reachable Floating Primary CTA (+ Tambah Pasien) */}
        {showFab && (
          <div className="pointer-events-none fixed inset-x-0 bottom-[calc(70px+env(safe-area-inset-bottom))] z-30 flex justify-center px-4">
            <div className="flex w-full max-w-[460px] justify-end pr-0.5">
              <button
                id="btn-add-patient"
                type="button"
                onClick={onOpenAddModal}
                className="pointer-events-auto inline-flex h-[52px] items-center gap-2 rounded-full bg-emerald-600 px-5 text-[15px] font-semibold text-white shadow-[0_10px_28px_-6px_rgba(5,150,105,0.55),0_2px_6px_rgba(0,0,0,0.12)] transition-all duration-150 hover:bg-emerald-500 active:scale-[0.96] dark:bg-emerald-500 dark:text-[#031F16] dark:shadow-[0_12px_30px_-6px_rgba(16,185,129,0.45)] dark:hover:bg-emerald-400"
              >
                <Plus className="h-5 w-5" strokeWidth={2.6} />
                <span>Tambah Pasien</span>
              </button>
            </div>
          </div>
        )}

        <BottomTabBar activeTab={activeTab} onChangeTab={onChangeTab} />
      </div>
    </div>
  );
}
