import React, { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { t } from '../utils/settings';

/** Asks before switching versions, so nobody loses the page they are on. */
export const UpdateNotice: React.FC = () => {
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();

  useEffect(() => {
    // An installed app can stay open for days, and the browser only looks for a new version on loading.
    const check = async () => {
      if (document.visibilityState !== 'visible') return;
      const registration = await navigator.serviceWorker?.getRegistration();
      // Fails without a signal. The next time will do.
      registration?.update().catch(() => {});
    };
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, []);

  return (
    <div role="status">
      {needRefresh && (
        <div className="flex items-center justify-center gap-3 bg-soft px-4 py-2">
          <p className="font-semibold">{t('Versi baru dah sedia', 'A new version is ready')}</p>
          <button type="button" onClick={() => updateServiceWorker()} className="btn btn-primary">{t('Muat semula', 'Reload')}</button>
        </div>
      )}
    </div>
  );
};
