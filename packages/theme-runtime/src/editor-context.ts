import { inject, provide, type InjectionKey } from 'vue';
import type { AdminThemeProfile } from '@nds/theme-core';
import type { ResolvedThemeMode } from '@nds/theme-core/model';
import type { ThemeShell } from './style-owner.js';
import type { PersistenceCoordination } from './persistence.js';

/** A reactive editor port. The host owns session and persistence; no layout or router contract. */
export interface ThemeEditorSession {
  readonly activeUserId: string;
  readonly activeShell: ThemeShell;
  readonly resolvedMode: ResolvedThemeMode;
  readonly savingTheme: boolean;
  readonly persistenceError: string;
  readonly persistenceCoordination: PersistenceCoordination;
  readonly adminTheme: {
    readonly effective: AdminThemeProfile;
    readonly draft: AdminThemeProfile | null;
    readonly dirty: boolean;
    readonly history: readonly AdminThemeProfile[];
    readonly revision: number;
    begin(): void;
    change(patch: Partial<AdminThemeProfile>): boolean;
    undo(): void;
    cancel(): void;
  };
  saveAdminTheme(): Promise<void>;
}
const editorSession: InjectionKey<ThemeEditorSession> = Symbol('nds-theme-editor-session');

export function provideThemeEditorSession(session: ThemeEditorSession): void {
  provide(editorSession, session);
}
export function useThemeEditorSession(): ThemeEditorSession {
  const session = inject(editorSession);
  if (!session) throw new Error('Theme Studio requires a ThemeEditorSession provider');
  return session;
}
