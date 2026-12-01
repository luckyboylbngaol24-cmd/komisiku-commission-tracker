import { useCallback, useState } from 'react';
import { ConfirmDialog } from './components/common/ConfirmDialog';
import { ToastContainer } from './components/common/ToastContainer';
import { AppShell } from './components/layout/AppShell';
import {
  TransactionSheet,
  type TransactionFormPayload,
} from './components/modals/TransactionSheet';
import {
  addTransaction,
  clearAllTransactions,
  deleteTransaction,
  restoreTransactions,
  updateTransaction,
} from './db/database';
import { usePwaStatus } from './hooks/usePwaStatus';
import { useTheme } from './hooks/useTheme';
import { useToast } from './hooks/useToast';
import { useAllTransactions, useJakartaClock } from './hooks/useTransactions';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import type { AppTab, Transaction } from './types/transaction';
import { calculateShiftFromTime, formatIDR, getShiftLabel } from './utils/commission';
import {
  formatDateDDMMYYYY,
  getJakartaDateString,
  getJakartaTimeString,
} from './utils/dateJakarta';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [dialogBusy, setDialogBusy] = useState(false);

  const { theme, setTheme, isDark } = useTheme();
  const { transactions, isLoading } = useAllTransactions();
  const { today, time } = useJakartaClock();
  const { toast, showToast, dismissToast } = useToast();
  const pwaStatus = usePwaStatus();

  const handleOpenAdd = useCallback(() => {
    setEditingTx(null);
    setSheetOpen(true);
  }, []);

  const handleOpenEdit = useCallback((tx: Transaction) => {
    setEditingTx(tx);
    setSheetOpen(true);
  }, []);

  const handleCloseSheet = useCallback(() => {
    setSheetOpen(false);
    setEditingTx(null);
  }, []);

  const handleSaveTransaction = useCallback(
    async (payload: TransactionFormPayload, keepOpen: boolean) => {
      try {
        if (editingTx) {
          await updateTransaction(editingTx.id, payload);
          setSheetOpen(false);
          setEditingTx(null);
          showToast('Transaksi diperbarui', {
            detail: `${formatDateDDMMYYYY(payload.date)} · ${payload.time} · ${formatIDR(payload.commission_amount)}`,
            tone: 'success',
          });
        } else {
          const created = await addTransaction(payload);
          if (!keepOpen) {
            setSheetOpen(false);
          }
          showToast('Komisi tercatat', {
            detail: `${getShiftLabel(created.shift)} (${created.time}) · +${formatIDR(created.commission_amount)}`,
            tone: 'success',
            actionLabel: 'Batalkan',
            onAction: () => {
              void deleteTransaction(created.id).then(() => {
                showToast('Pencatatan dibatalkan', { tone: 'info' });
              });
            },
          });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal menyimpan transaksi.';
        showToast('Gagal menyimpan', { detail: message, tone: 'error' });
      }
    },
    [editingTx, showToast],
  );

  const handleQuickAddNow = useCallback(async () => {
    const nowDate = getJakartaDateString();
    const nowTime = getJakartaTimeString();
    const calc = calculateShiftFromTime(nowTime);

    if (!calc.isValid || !calc.shift || calc.commission_amount === null) {
      showToast('Di luar jam operasional (09:00–21:00)', {
        detail: 'Silakan pilih waktu penanganan secara manual.',
        tone: 'warning',
      });
      setEditingTx(null);
      setSheetOpen(true);
      return;
    }

    const created = await addTransaction({
      date: nowDate,
      time: nowTime,
      shift: calc.shift,
      commission_amount: calc.commission_amount,
    });

    showToast(`+${formatIDR(created.commission_amount)} tercatat`, {
      detail: `${getShiftLabel(created.shift)} · Pukul ${created.time} WIB`,
      tone: 'success',
      actionLabel: 'Batalkan',
      onAction: () => {
        void deleteTransaction(created.id).then(() => {
          showToast('Transaksi dibatalkan', { tone: 'info' });
        });
      },
    });
  }, [showToast]);

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingTx || dialogBusy) return;
    setDialogBusy(true);
    try {
      await deleteTransaction(deletingTx.id);
      const removed = deletingTx;
      setDeletingTx(null);
      showToast('Transaksi dihapus', {
        detail: `${formatDateDDMMYYYY(removed.date)} · ${removed.time} · ${formatIDR(removed.commission_amount)}`,
        tone: 'info',
      });
    } finally {
      setDialogBusy(false);
    }
  }, [deletingTx, dialogBusy, showToast]);

  const handleRestoreBackup = useCallback(
    async (incoming: Transaction[], mode: 'merge' | 'replace') => {
      try {
        const res = await restoreTransactions(incoming, mode);
        showToast('Restore database berhasil', {
          detail: `${res.importedCount} transaksi dipulihkan · Total tersimpan ${res.totalCount}`,
          tone: 'success',
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat restore.';
        showToast('Restore gagal', { detail: msg, tone: 'error' });
      }
    },
    [showToast],
  );

  const handleConfirmClearAll = useCallback(async () => {
    if (dialogBusy) return;
    setDialogBusy(true);
    try {
      await clearAllTransactions();
      setConfirmClearAll(false);
      showToast('Seluruh data lokal telah dihapus', { tone: 'info' });
    } finally {
      setDialogBusy(false);
    }
  }, [dialogBusy, showToast]);

  const handleNotify = useCallback(
    (
      message: string,
      detail?: string,
      tone: 'success' | 'warning' | 'error' | 'info' = 'success',
    ) => {
      showToast(message, { detail, tone });
    },
    [showToast],
  );

  return (
    <>
      <ToastContainer toast={toast} onDismiss={dismissToast} />

      <AppShell
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onOpenAddModal={handleOpenAdd}
        isOnline={pwaStatus.isOnline}
      >
        {isLoading ? (
          <div className="space-y-4 pt-6">
            <div className="h-8 w-40 animate-pulse rounded-xl bg-black/[0.06] dark:bg-white/[0.08]" />
            <div className="h-44 animate-pulse rounded-[24px] bg-black/[0.06] dark:bg-white/[0.08]" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-28 animate-pulse rounded-[20px] bg-black/[0.06] dark:bg-white/[0.08]" />
              <div className="h-28 animate-pulse rounded-[20px] bg-black/[0.06] dark:bg-white/[0.08]" />
            </div>
          </div>
        ) : activeTab === 'dashboard' ? (
          <DashboardPage
            transactions={transactions}
            today={today}
            currentTime={time}
            isDark={isDark}
            onQuickAddNow={handleQuickAddNow}
            onOpenAddModal={handleOpenAdd}
            onEditTransaction={handleOpenEdit}
            onNavigateTab={setActiveTab}
          />
        ) : activeTab === 'history' ? (
          <HistoryPage
            transactions={transactions}
            today={today}
            onEditTransaction={handleOpenEdit}
            onDeleteRequest={setDeletingTx}
          />
        ) : activeTab === 'reports' ? (
          <ReportsPage
            transactions={transactions}
            today={today}
            isDark={isDark}
            onNotify={handleNotify}
          />
        ) : (
          <SettingsPage
            transactions={transactions}
            today={today}
            theme={theme}
            onChangeTheme={setTheme}
            pwaStatus={pwaStatus}
            onRestoreBackup={handleRestoreBackup}
            onRequestClearAll={() => setConfirmClearAll(true)}
            onNotify={handleNotify}
          />
        )}
      </AppShell>

      {sheetOpen && (
        <TransactionSheet
          key={editingTx?.id ?? 'new-transaction'}
          open={sheetOpen}
          editingTransaction={editingTx}
          onClose={handleCloseSheet}
          onSave={handleSaveTransaction}
        />
      )}

      <ConfirmDialog
        open={deletingTx !== null}
        title="Hapus Transaksi?"
        description={
          deletingTx
            ? `Transaksi ${formatDateDDMMYYYY(deletingTx.date)} pukul ${deletingTx.time} (${getShiftLabel(deletingTx.shift)} · ${formatIDR(deletingTx.commission_amount)}) akan dihapus permanen dan total laporan diperbarui.`
            : ''
        }
        confirmLabel="Hapus"
        destructive
        busy={dialogBusy}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeletingTx(null)}
      />

      <ConfirmDialog
        open={confirmClearAll}
        title="Hapus Semua Data?"
        description={`Semua ${transactions.length} transaksi lokal akan dihapus permanen dari perangkat ini. Pastikan Anda sudah membuat file Backup JSON terlebih dahulu.`}
        confirmLabel="Hapus Semua"
        destructive
        busy={dialogBusy}
        onConfirm={() => void handleConfirmClearAll()}
        onCancel={() => setConfirmClearAll(false)}
      />
    </>
  );
}

export default App;
