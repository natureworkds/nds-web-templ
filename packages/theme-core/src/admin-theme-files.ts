import { exportAdminThemeCss, exportOfficialThemeCss } from './admin-compiler.js';
import { ADMIN_THEME_JSON_LIMIT, parseAdminThemeJson, type AdminThemeProfile } from './admin-profile.js';

export type ThemeFileKind = 'official-css' | 'nds-css' | 'json';

export function exportThemeFile(profile: AdminThemeProfile, kind: ThemeFileKind) {
  switch (kind) {
    case 'official-css':
      return { name: 'theme.css', text: exportOfficialThemeCss(profile), type: 'text/css' };
    case 'nds-css':
      return { name: 'admin.theme.css', text: exportAdminThemeCss(profile), type: 'text/css' };
    case 'json':
      return { name: 'theme-profile.json', text: JSON.stringify(profile, null, 2), type: 'application/json' };
  }
}

interface ImportContext {
  user: string;
  shell: string;
  revision: number;
  brand: string;
}

export interface ThemeImportTicket {
  id: number;
  context: ImportContext;
}

export type ThemeImportResult =
  | { status: 'ready'; ticket: ThemeImportTicket; profile: AdminThemeProfile }
  | { status: 'invalid' }
  | { status: 'stale' };

/** A file read is asynchronous. A newer import, cancel, editing revision,
 * shell departure or account switch must invalidate the old result. */
export function createThemeImportGate(context: () => ImportContext) {
  let generation = 0;
  function cancel() {
    generation += 1;
  }
  function isCurrent(ticket: ThemeImportTicket) {
    const value = context();
    return (
      ticket.id === generation &&
      value.shell === 'admin' &&
      value.user === ticket.context.user &&
      value.revision === ticket.context.revision &&
      value.brand === ticket.context.brand
    );
  }
  async function read(file: { size: number; text(): Promise<string> }): Promise<ThemeImportResult> {
    const ticket = { id: ++generation, context: { ...context() } };
    try {
      if (!isCurrent(ticket)) return { status: 'stale' };
      if (file.size > ADMIN_THEME_JSON_LIMIT) throw new Error('size');
      const profile = parseAdminThemeJson(await file.text());
      return isCurrent(ticket) ? { status: 'ready', ticket, profile } : { status: 'stale' };
    } catch {
      return { status: isCurrent(ticket) ? 'invalid' : 'stale' };
    }
  }
  return { read, cancel, isCurrent };
}
