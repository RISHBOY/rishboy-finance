import { useState } from 'react';
import { securityService } from '../services/security.service';
import { APP_VERSION } from '../config/appVersion';

export default function Settings() {
  const [pinEnabled, setPinEnabled] = useState(() => securityService.isEnabled());
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [disablePin, setDisablePin] = useState('');
  const [legacyCurrentPin, setLegacyCurrentPin] = useState('');
  const [legacyNewPin, setLegacyNewPin] = useState('');
  const [legacyConfirmPin, setLegacyConfirmPin] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [newPinConfirm, setNewPinConfirm] = useState('');
  const [showDisableConfirm, setShowDisableConfirm] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSetupPin(e: React.FormEvent) {
    e.preventDefault();
    setMessage('');
    setError('');
    if (!/^\d{4}$/.test(pin)) {
      setError('PIN must be exactly 4 digits.');
      return;
    }
    if (pin !== confirmPin) {
      setError('PIN and confirmation do not match.');
      return;
    }
    try {
      await securityService.setupPin(pin);
      setPin('');
      setConfirmPin('');
      setPinEnabled(true);
      setMessage('4-digit PIN lock enabled.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to setup PIN.');
    }
  }

  async function handleLegacyPinMigration(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!/^\d{4}$/.test(legacyNewPin) || legacyNewPin !== legacyConfirmPin) {
      setError('New PIN must be exactly 4 digits and both entries must match.');
      return;
    }
    try {
      const valid = await securityService.verifyPin(legacyCurrentPin);
      if (!valid) { setError('Incorrect existing PIN.'); return; }
      await securityService.setupPin(legacyNewPin);
      setLegacyCurrentPin(''); setLegacyNewPin(''); setLegacyConfirmPin('');
      setMessage('Your old PIN has been replaced with a 4-digit PIN.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update PIN.');
    }
  }

  async function handleChangePin(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setMessage('');
    if (!/^\d{4}$/.test(newPin) || newPin !== newPinConfirm) {
      setError('New PIN must be exactly 4 digits and both entries must match.');
      return;
    }
    try {
      const changed = await securityService.changePin(currentPin, newPin);
      if (!changed) { setError('Current PIN is incorrect.'); return; }
      setCurrentPin(''); setNewPin(''); setNewPinConfirm('');
      setMessage('PIN updated successfully.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to change PIN.'); }
  }

  async function handleDisablePin(e: React.FormEvent) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const valid = await securityService.disableWithPin(disablePin);
      if (!valid) {
        setError('Incorrect PIN. PIN lock remains enabled.');
        return;
      }
      setDisablePin('');
      setShowDisableConfirm(false);
      setPinEnabled(false);
      setMessage('PIN lock disabled.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to disable PIN.');
    }
  }

  return (
    <section className="page-content">
      <h1>Settings</h1>
      <p className="muted">Security, appearance and app information.</p>

      <article className="finance-form">
        <h2>App Security</h2>
        {!pinEnabled ? (
          <form onSubmit={handleSetupPin} className="settings-inner-form">
            <p className="muted">Create a 4-digit PIN to lock this app after 5 minutes of inactivity.</p>
            <label>New 4-digit PIN
              <input type="password" inputMode="numeric" autoComplete="new-password"
                minLength={4} maxLength={4} pattern="[0-9]{4}" value={pin}
                onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••" required />
            </label>
            <label>Confirm PIN
              <input type="password" inputMode="numeric" autoComplete="new-password"
                minLength={4} maxLength={4} pattern="[0-9]{4}" value={confirmPin}
                onChange={e => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••" required />
            </label>
            <button type="submit" className="submit-button" disabled={pin.length !== 4 || confirmPin.length !== 4}>Enable PIN Lock</button>
          </form>
        ) : (
          <div className="settings-inner-form">
            <p className="income-text">PIN lock is enabled.</p>
            {securityService.isLegacyPin() ? (
              <form onSubmit={handleLegacyPinMigration} className="settings-inner-form">
                <p className="muted">This project previously used a longer PIN. Enter it once to migrate to the new 4-digit PIN.</p>
                <label>Existing PIN<input type="password" inputMode="numeric" maxLength={12} value={legacyCurrentPin} onChange={e => setLegacyCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 12))} required /></label>
                <label>New 4-digit PIN<input type="password" inputMode="numeric" maxLength={4} value={legacyNewPin} onChange={e => setLegacyNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))} required /></label>
                <label>Confirm new PIN<input type="password" inputMode="numeric" maxLength={4} value={legacyConfirmPin} onChange={e => setLegacyConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))} required /></label>
                <button className="submit-button" disabled={!legacyCurrentPin || legacyNewPin.length !== 4 || legacyConfirmPin.length !== 4}>Update to 4-digit PIN</button>
              </form>
            ) : null}
            <p className="muted">The app automatically locks after 5 minutes of inactivity.</p>
            {!securityService.isLegacyPin() && (
              <form onSubmit={handleChangePin} className="settings-inner-form">
                <h3>Change PIN</h3>
                <label>Current PIN<input type="password" inputMode="numeric" maxLength={4} value={currentPin} onChange={e => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))} required /></label>
                <label>New PIN<input type="password" inputMode="numeric" maxLength={4} value={newPin} onChange={e => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))} required /></label>
                <label>Confirm new PIN<input type="password" inputMode="numeric" maxLength={4} value={newPinConfirm} onChange={e => setNewPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 4))} required /></label>
                <button className="submit-button" disabled={currentPin.length !== 4 || newPin.length !== 4 || newPinConfirm.length !== 4}>Update PIN</button>
              </form>
            )}
            {!showDisableConfirm ? (
              <button type="button" onClick={() => {
                setError('');
                setMessage('');
                setShowDisableConfirm(true);
              }}>Disable PIN Lock</button>
            ) : (
              <form onSubmit={handleDisablePin} className="settings-inner-form">
                <label>Enter current 4-digit PIN
                  <input type="password" inputMode="numeric" maxLength={securityService.isLegacyPin() ? 12 : 4}
                    value={disablePin}
                    onChange={e => setDisablePin(e.target.value.replace(/\D/g, '').slice(0, securityService.isLegacyPin() ? 12 : 4))}
                    required />
                </label>
                <div className="button-row">
                  <button type="submit" className="submit-button" disabled={!securityService.canSubmitPin(disablePin)}>Confirm & Disable</button>
                  <button type="button" onClick={() => {
                    setShowDisableConfirm(false);
                    setDisablePin('');
                  }}>Cancel</button>
                </div>
              </form>
            )}
          </div>
        )}
      </article>

      <article className="finance-card settings-about">
        <h2>About this app</h2>
        <p><strong>RISHBOY Finance</strong></p>
        <p className="muted">Personal Finance Management · Offline-first</p>
        <p className="muted">Current version: v{APP_VERSION} · Open Updates from the sidebar to check for releases.</p>
        <p className="creator-watermark"><strong>Created by RISHBOY</strong></p>
        <p className="muted">Your financial records are stored locally on this device. Keep regular backups.</p>
        <div className="settings-contact">
          <strong>Contact & Support</strong>
          <p className="muted">For app information, support and updates, visit the developer website.</p>
          <a href="https://rishboy.vip" target="_blank" rel="noopener noreferrer">
            https://rishboy.vip
          </a>
        </div>
      </article>

      {message && <p role="status" className="success-message">{message}</p>}
      {error && <p role="alert" className="form-error">{error}</p>}
    </section>
  );
}
