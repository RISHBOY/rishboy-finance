import { useRef, useState } from 'react';
import { Download, Upload, ShieldCheck, FileSpreadsheet } from 'lucide-react';
import { backupService } from '../services/backup.service';
import { csvService } from '../services/csv.service';

export default function Backup() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [exportPassword, setExportPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [restorePassword, setRestorePassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function exportBackup(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    if (exportPassword.length < 10) {
      setError('Use a backup password with at least 10 characters.');
      return;
    }
    if (exportPassword !== confirmPassword) {
      setError('Backup passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await backupService.exportJSON(exportPassword);
      setMessage('Encrypted backup download has been started. Keep the password safe; it cannot be recovered.');
      setExportPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Backup export failed.');
    } finally {
      setBusy(false);
    }
  }

  async function restoreBackup(e: React.FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError('Choose a JSON backup file first.');
      return;
    }
    if (!window.confirm('Restore replaces the current data on this device. Make a backup of the current data first. Continue?')) return;

    setBusy(true);
    setError('');
    setMessage('');
    try {
      await backupService.importJSON(file, restorePassword);
      setMessage('Backup restored successfully. Reloading the app…');
      window.setTimeout(() => window.location.reload(), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed.');
    } finally {
      setBusy(false);
    }
  }

  async function exportCSV() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await csvService.exportTransactions();
      setMessage('CSV export started.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV export failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="page-content">
      <h1>Backup & Restore</h1>
      <p className="muted">Save a protected copy of your records or restore them on this device.</p>

      <article className="finance-form backup-panel">
        <div className="backup-heading">
          <ShieldCheck size={23} />
          <div><h2>Encrypted JSON Backup</h2><p className="muted">AES-256-GCM encryption protects your backup file.</p></div>
        </div>
        <form onSubmit={exportBackup} className="settings-inner-form">
          <label>Backup password (minimum 10 characters)
            <input type="password" autoComplete="new-password" value={exportPassword}
              onChange={e => setExportPassword(e.target.value)} minLength={10} required />
          </label>
          <label>Confirm backup password
            <input type="password" autoComplete="new-password" value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)} minLength={10} required />
          </label>
          <button className="submit-button" disabled={busy}>
            <Download size={18} /> {busy ? 'Working…' : 'Download Encrypted Backup'}
          </button>
        </form>
        <p className="backup-warning">Important: The backup password is not stored in this app. If you forget it, the backup cannot be decrypted.</p>
      </article>

      <article className="finance-form backup-panel">
        <div className="backup-heading">
          <Upload size={23} />
          <div><h2>Restore from Backup</h2><p className="muted">Choose a current encrypted backup or an older Phase-J JSON backup.</p></div>
        </div>
        <form onSubmit={restoreBackup} className="settings-inner-form">
          <label>Backup file
            <input ref={fileRef} type="file" accept=".json,application/json" required />
          </label>
          <label>Backup password (required for encrypted backups)
            <input type="password" autoComplete="current-password" value={restorePassword}
              onChange={e => setRestorePassword(e.target.value)} />
          </label>
          <button className="submit-button" disabled={busy}>
            <Upload size={18} /> {busy ? 'Restoring…' : 'Restore Backup'}
          </button>
        </form>
        <p className="backup-warning">Restore replaces the financial records currently stored on this device. Always keep a separate backup copy.</p>
      </article>

      <article className="finance-card backup-panel">
        <div className="backup-heading">
          <FileSpreadsheet size={23} />
          <div><h2>Transactions CSV Export</h2><p className="muted">Export transaction rows for Excel or spreadsheet analysis.</p></div>
        </div>
        <button type="button" onClick={() => void exportCSV()} disabled={busy} className="submit-button">
          <Download size={18} /> Download Transactions CSV
        </button>
      </article>

      {message && <p role="status" className="success-message">{message}</p>}
      {error && <p role="alert" className="form-error">{error}</p>}
    </section>
  );
}
