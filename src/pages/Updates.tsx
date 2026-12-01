import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, RefreshCw, Smartphone, Globe } from 'lucide-react';
import { APP_VERSION } from '../config/appVersion';
import { checkForUpdates, hasNewVersion, isNativeApp, openUpdateDownload, type ReleaseManifest } from '../services/update.service';

export default function Updates() {
  const [manifest, setManifest] = useState<ReleaseManifest | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkedAt, setCheckedAt] = useState('');
  const [error, setError] = useState('');
  const native = isNativeApp();

  const check = useCallback(async () => {
    setChecking(true);
    setError('');
    try {
      const latest = await checkForUpdates();
      setManifest(latest);
      setCheckedAt(new Date().toLocaleString());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not check for updates.');
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => { void check(); }, [check]);

  const updateAvailable = manifest ? hasNewVersion(manifest) : false;
  const downloadUrl = native ? manifest?.apkUrl : manifest?.websiteUrl;

  return (
    <section className="page-content update-center-page">
      <div className="section-heading">
        <div><h1>Update Center</h1><p className="muted">Check releases and keep MR RISHBOY Finance up to date.</p></div>
        <button type="button" className="secondary-button" onClick={() => void check()} disabled={checking}>
          <RefreshCw size={16} className={checking ? 'spin' : ''} /> Check updates
        </button>
      </div>

      <article className="finance-card update-version-card">
        <div className="update-platform-icon">{native ? <Smartphone size={24} /> : <Globe size={24} />}</div>
        <div className="update-version-copy"><span className="muted">Installed version</span><h2>v{APP_VERSION}</h2><span className="muted">{native ? 'Android application' : 'Website / PWA'}</span></div>
        {manifest && <span className={`update-status ${updateAvailable ? 'available' : 'current'}`}>{updateAvailable ? 'Update available' : 'Up to date'}</span>}
      </article>

      {checking && <p className="muted">Checking the release server…</p>}
      {error && <p className="form-error update-error"><AlertCircle size={17} /> {error}</p>}
      {manifest && (
        <article className="finance-card">
          <div className="section-heading"><div><h2>{manifest.title || 'Latest release'} · v{manifest.version}</h2><p className="muted">{manifest.releaseDate ? `Released ${manifest.releaseDate}` : 'Latest published release'}</p></div>{updateAvailable ? <AlertCircle color="#e6a23c" /> : <CheckCircle2 color="#22c55e" />}</div>
          <h3>What's included</h3>
          <ul className="release-notes-list">{manifest.notes.map((note, index) => <li key={`${index}-${note}`}>{note}</li>)}</ul>
          {updateAvailable ? (
            downloadUrl ? <button type="button" className="submit-button update-download-button" onClick={() => openUpdateDownload(downloadUrl)}><Download size={18} /> {native ? 'Download Android APK' : 'Open latest website'}</button> : <p className="muted">The latest release is published, but its {native ? 'APK' : 'website'} link has not been configured yet.</p>
          ) : <p className="update-success"><CheckCircle2 size={17} /> You are using the latest version.</p>}
          {manifest.minSupportedVersion && <p className="muted">Minimum supported version: {manifest.minSupportedVersion}</p>}
        </article>
      )}
      {checkedAt && <p className="muted update-checked-at">Last checked: {checkedAt}</p>}
      <article className="finance-card"><h2>How updates work</h2><ul className="release-notes-list"><li>Website/PWA updates are installed by the browser service worker.</li><li>Android updates are downloaded as an APK and installed after Android confirms the package signature.</li><li>Your finance data is stored locally; always export a backup before major updates.</li></ul></article>
    </section>
  );
}
