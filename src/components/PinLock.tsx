import { useState } from 'react';
import { securityService } from '../services/security.service';

interface Props {
  onUnlock: () => void;
}

export default function PinLock({ onUnlock }: Props) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const legacy = securityService.isLegacyPin();

  async function unlock() {
    if (!securityService.canSubmitPin(pin)) {
      setError(legacy ? 'Enter your existing PIN (6–12 digits).' : 'Enter your 4-digit PIN.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const valid = await securityService.verifyPin(pin);
      if (valid) {
        setPin('');
        onUnlock();
      } else {
        setError('Incorrect PIN. Please try again.');
        setPin('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify PIN.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="pin-screen">
      <form className="finance-card pin-card" onSubmit={e => {
        e.preventDefault();
        void unlock();
      }}>
        <div className="pin-brand-mark">MR</div>
        <h1>MR RISHBOY Finance</h1>
        <p>{legacy ? 'Enter your existing PIN to unlock, then change it to a 4-digit PIN in Settings.' : 'Enter your 4-digit PIN to unlock.'}</p>
        <input
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          maxLength={legacy ? 12 : 4}
          pattern={legacy ? '[0-9]{6,12}' : '[0-9]{4}'}
          value={pin}
          onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, legacy ? 12 : 4))}
          aria-label="4-digit PIN"
          autoFocus
        />
        {error && <p role="alert" className="form-error">{error}</p>}
        <button className="submit-button" disabled={busy || !securityService.canSubmitPin(pin)}>
          {busy ? 'Checking…' : 'Unlock'}
        </button>
        <small className="muted">Created by MR RISHBOY</small>
      </form>
    </main>
  );
}
