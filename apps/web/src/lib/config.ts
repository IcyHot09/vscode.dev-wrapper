// ── Persistent config helpers (localStorage) ──────────────────────────────────
const BRIDGE_URL_KEY = 'code-mobile:bridgeUrl';

export function getBridgeUrl(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(BRIDGE_URL_KEY);
}

export function setBridgeUrl(url: string): void {
  localStorage.setItem(BRIDGE_URL_KEY, url);
}

export function clearConfig(): void {
  localStorage.removeItem(BRIDGE_URL_KEY);
}
