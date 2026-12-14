export const APP_NAME = 'SpoolX';
export const APP_TAGLINE = 'Spool tracking for pipe fabrication shops';
export const APP_VERSION = '0.1.0';
export const APP_COMPANY = 'SpoolX';

export const STORAGE_KEYS = {
  session: 'spoolx.session',
  theme: 'spoolx.theme',
  sidenavCollapsed: 'spoolx.sidenav-collapsed',
  // Bump the version when column layouts change, so stale saved layouts are ignored.
  gridState: 'spoolx.grid.v3',
} as const;

/** Simulated network latency for mock repositories (phase 1 only). */
export const MOCK_LATENCY_MS = 300;

/** Phase 1 demo sign-in. Every mock user shares this password. Remove in phase 2. */
export const DEMO_PASSWORD = 'Demo@1234';
export const DEMO_EMAIL_DOMAIN = 'spoolx.demo';

/** Phase 1 demo accounts shown on the login page: `<handle>@spoolx.demo`. */
export const DEMO_ACCOUNT_HANDLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  STORE_KEEPER: 'store',
  FOREMAN: 'foreman',
  QC_INSPECTOR: 'qc',
  DISPATCH: 'dispatch',
  DOCUMENT_CONTROLLER: 'docs',
  THIRD_PARTY_INSPECTOR: 'tpi',
  CLIENT: 'client',
} as const satisfies Record<string, string>;

export function demoEmail(handle: string): string {
  return `${handle}@${DEMO_EMAIL_DOMAIN}`;
}
