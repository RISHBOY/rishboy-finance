const SETTINGS_KEY = 'finance-security-v1';
const SECURITY_CHANGE_EVENT = 'finance-security-change';

interface SecuritySettings {
  salt: string;
  verifier: string;
  failedAttempts: number;
  lockoutLevel?: number;
  pinLength?: number;
  lockedUntil: number;
  enabled: boolean;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), c => c.charCodeAt(0));
}

function getSettings(): SecuritySettings | null {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as SecuritySettings;
    if (
      typeof value.salt !== 'string' ||
      typeof value.verifier !== 'string' ||
      !Number.isInteger(value.failedAttempts) ||
      (value.lockoutLevel !== undefined && !Number.isInteger(value.lockoutLevel)) ||
      (value.pinLength !== undefined && !Number.isInteger(value.pinLength)) ||
      typeof value.lockedUntil !== 'number' ||
      typeof value.enabled !== 'boolean'
    ) return null;
    return value;
  } catch {
    return null;
  }
}

function saveSettings(settings: SecuritySettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function announceChange() {
  window.dispatchEvent(new Event(SECURITY_CHANGE_EVENT));
}

async function deriveVerifier(pin: string, salt: Uint8Array) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: new Uint8Array(salt),
      iterations: 310000,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );
  return new Uint8Array(bits);
}

function validPin(pin: string, legacy = false) {
  return legacy ? /^\d{6,12}$/.test(pin) : /^\d{4}$/.test(pin);
}

export const securityService = {
  isEnabled() {
    return getSettings()?.enabled === true;
  },

  isLegacyPin() {
    const settings = getSettings();
    return settings?.enabled === true && settings.pinLength !== 4;
  },

  canSubmitPin(pin: string) {
    return validPin(pin, this.isLegacyPin());
  },

  async setupPin(pin: string) {
    if (!validPin(pin)) {
      throw new Error('PIN must be exactly 4 digits.');
    }
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const verifier = await deriveVerifier(pin, salt);
    saveSettings({
      salt: toBase64(salt),
      verifier: toBase64(verifier),
      failedAttempts: 0,
      lockoutLevel: 0,
      pinLength: 4,
      lockedUntil: 0,
      enabled: true
    });
    announceChange();
  },

  async verifyPin(pin: string): Promise<boolean> {
    const settings = getSettings();
    if (!settings || !settings.enabled) return true;
    const legacy = settings.pinLength !== 4;
    if (!validPin(pin, legacy)) return false;

    const remaining = settings.lockedUntil - Date.now();
    if (remaining > 0) {
      const seconds = Math.ceil(remaining / 1000);
      throw new Error(`Too many attempts. Try again in ${seconds} seconds.`);
    }

    const candidate = await deriveVerifier(pin, fromBase64(settings.salt));
    const expected = fromBase64(settings.verifier);
    let difference = candidate.length ^ expected.length;
    for (let i = 0; i < Math.min(candidate.length, expected.length); i++) {
      difference |= candidate[i] ^ expected[i];
    }
    const matches = difference === 0;

    if (matches) {
      settings.failedAttempts = 0;
      settings.lockedUntil = 0;
      settings.lockoutLevel = 0;
      saveSettings(settings);
      return true;
    }

    settings.failedAttempts += 1;
    if (settings.failedAttempts >= 5) {
      settings.failedAttempts = 0;
      settings.lockoutLevel = Math.min((settings.lockoutLevel ?? 0) + 1, 4);
      const cooldowns = [30, 60, 180, 600];
      const seconds = cooldowns[Math.min((settings.lockoutLevel ?? 1) - 1, cooldowns.length - 1)];
      settings.lockedUntil = Date.now() + seconds * 1000;
    }
    saveSettings(settings);
    return false;
  },

  async changePin(currentPin: string, newPin: string) {
    if (!/^\d{4}$/.test(newPin)) throw new Error('New PIN must be exactly 4 digits.');
    const valid = await this.verifyPin(currentPin);
    if (!valid) return false;
    await this.setupPin(newPin);
    return true;
  },

  async disableWithPin(pin: string) {
    const valid = await this.verifyPin(pin);
    if (!valid) return false;
    localStorage.removeItem(SETTINGS_KEY);
    announceChange();
    return true;
  },

  disable() {
    localStorage.removeItem(SETTINGS_KEY);
    announceChange();
  }
};
