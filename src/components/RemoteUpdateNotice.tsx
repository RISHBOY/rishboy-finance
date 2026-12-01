import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { checkForUpdates, hasNewVersion, isNativeApp, openUpdateDownload, type ReleaseManifest } from '../services/update.service';

const DISMISSED_RELEASE_KEY = 'finance-dismissed-release';

interface Props { onOpenUpdateCenter: () => void; }

export default function RemoteUpdateNotice({ onOpenUpdateCenter }: Props) {
  const [release, setRelease] = useState<ReleaseManifest | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    checkForUpdates().then(latest => {
      if (active && hasNewVersion(latest)) setRelease(latest);
    }).catch(error => console.warn('Could not check for a newer app release:', error));
    return () => { active = false; };
  }, []);

  if (!release || dismissed || localStorage.getItem(DISMISSED_RELEASE_KEY) === release.version) return null;
  const downloadUrl = isNativeApp() ? release.apkUrl : release.websiteUrl;

  function dismiss() {
    localStorage.setItem(DISMISSED_RELEASE_KEY, release!.version);
    setDismissed(true);
  }

  return (
    <aside className="remote-update-notice" role="status">
      <div className="remote-update-copy"><strong>New version available · v{release.version}</strong><span>{release.title || 'A new MR RISHBOY Finance release is ready.'}</span></div>
      {downloadUrl && <button type="button" onClick={() => openUpdateDownload(downloadUrl)}><Download size={16} /> {isNativeApp() ? 'Download APK' : 'Open update'}</button>}
      <button type="button" className="remote-update-details" onClick={onOpenUpdateCenter}>Details</button>
      <button type="button" className="remote-update-close" onClick={dismiss} aria-label="Dismiss update notification"><X size={17} /></button>
    </aside>
  );
}
