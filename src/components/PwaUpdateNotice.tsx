import { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';

export default function PwaUpdateNotice() {
  const [updateReady, setUpdateReady] = useState(false);
  const [applyUpdate, setApplyUpdate] = useState<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() { setUpdateReady(true); },
      onRegisteredSW(_url, registration) {
        if (registration) console.info('MR RISHBOY Finance service worker registered');
      }
    });
    setApplyUpdate(() => updateSW);
  }, []);

  if (!updateReady) return null;

  return (
    <div className="pwa-update-notice" role="status">
      <div><strong>Website update available</strong><span>A new version is ready to install.</span></div>
      <button type="button" onClick={() => void applyUpdate?.(true)}><RefreshCw size={16} /> Update now</button>
      <button type="button" className="icon-only-button" onClick={() => setUpdateReady(false)} aria-label="Dismiss"><X size={17} /></button>
    </div>
  );
}
