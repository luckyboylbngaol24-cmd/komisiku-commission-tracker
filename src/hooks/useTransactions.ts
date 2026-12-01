import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { db } from '../db/database';
import type { Transaction } from '../types/transaction';
import { getJakartaDateString, getJakartaTimeString } from '../utils/dateJakarta';

/** Reactive live query of all transactions from local IndexedDB */
export function useAllTransactions(): {
  transactions: Transaction[];
  isLoading: boolean;
} {
  const result = useLiveQuery(() => db.transactions.toArray(), []);
  return {
    transactions: result ?? [],
    isLoading: result === undefined,
  };
}

/** Keeps Asia/Jakarta date and 24-hour time fresh while app stays open */
export function useJakartaClock() {
  const [now, setNow] = useState(() => ({
    today: getJakartaDateString(),
    time: getJakartaTimeString(),
  }));

  useEffect(() => {
    const sync = () => {
      const nextToday = getJakartaDateString();
      const nextTime = getJakartaTimeString();
      setNow((prev) =>
        prev.today === nextToday && prev.time === nextTime
          ? prev
          : { today: nextToday, time: nextTime },
      );
    };

    const interval = window.setInterval(sync, 15_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') sync();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return now;
}
