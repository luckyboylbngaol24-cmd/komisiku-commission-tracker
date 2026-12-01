import { useEffect, useState } from 'react';
import { requestPersistentStorage } from '../db/database';

export interface PwaStatus {
  isOnline: boolean;
  isStandalone: boolean;
  isIos: boolean;
  isPersisted: boolean;
  storageUsageBytes: number | null;
}

export function usePwaStatus(): PwaStatus {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [isPersisted, setIsPersisted] = useState(false);
  const [storageUsageBytes, setStorageUsageBytes] = useState<number | null>(null);

  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true);

  const isIos =
    typeof navigator !== 'undefined' &&
    (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    let active = true;
    void requestPersistentStorage().then((persisted) => {
      if (active) setIsPersisted(persisted);
    });

    if (navigator.storage?.estimate) {
      void navigator.storage
        .estimate()
        .then((est) => {
          if (active && typeof est.usage === 'number') {
            setStorageUsageBytes(est.usage);
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return {
    isOnline,
    isStandalone,
    isIos,
    isPersisted,
    storageUsageBytes,
  };
}
