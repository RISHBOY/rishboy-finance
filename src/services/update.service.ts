import { Capacitor } from '@capacitor/core';
import { APP_VERSION } from '../config/appVersion';

export interface ReleaseManifest {
  app: string;
  version: string;
  releaseDate?: string;
  title?: string;
  notes: string[];
  websiteUrl?: string;
  apkUrl?: string;
  minSupportedVersion?: string;
}

const MANIFEST_URL = import.meta.env.VITE_UPDATE_MANIFEST_URL?.trim();

function versionParts(value: string): number[] {
  return value.split('.').map(part => Number.parseInt(part, 10));
}

export function isVersionNewer(latest: string, current: string): boolean {
  const a = versionParts(latest);
  const b = versionParts(current);
  if (!a.length || !b.length || [...a, ...b].some(Number.isNaN)) return false;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const left = a[i] ?? 0;
    const right = b[i] ?? 0;
    if (left !== right) return left > right;
  }
  return false;
}

export function getUpdateManifestUrl(): string {
  // On Android, set VITE_UPDATE_MANIFEST_URL to the public HTTPS URL at build time.
  return MANIFEST_URL || `${window.location.origin}/update.json`;
}

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

export async function checkForUpdates(): Promise<ReleaseManifest> {
  const response = await fetch(getUpdateManifestUrl(), {
    cache: 'no-store',
    headers: { Accept: 'application/json' }
  });
  if (!response.ok) throw new Error(`Update server returned HTTP ${response.status}`);

  const data: unknown = await response.json();
  if (!data || typeof data !== 'object') throw new Error('Invalid update manifest.');
  const manifest = data as Partial<ReleaseManifest>;

  if (manifest.app !== 'MR RISHBOY Finance' || typeof manifest.version !== 'string' ||
      !/^\d+\.\d+\.\d+$/.test(manifest.version) || !Array.isArray(manifest.notes) ||
      !manifest.notes.every(note => typeof note === 'string')) {
    throw new Error('The update manifest format is invalid.');
  }

  for (const link of [manifest.websiteUrl, manifest.apkUrl]) {
    if (link && (!/^https:\/\//i.test(link))) throw new Error('Update links must use HTTPS.');
  }

  return manifest as ReleaseManifest;
}

export function hasNewVersion(manifest: ReleaseManifest): boolean {
  return isVersionNewer(manifest.version, APP_VERSION);
}

export function openUpdateDownload(url: string): void {
  if (!/^https:\/\//i.test(url)) throw new Error('A valid HTTPS download link is required.');
  // Android opens the download in the system browser so APK download handling is reliable.
  if (isNativeApp()) {
    window.open(url, '_system');
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
