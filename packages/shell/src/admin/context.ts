import { inject, provide, type CSSProperties, type InjectionKey, type MaybeRefOrGetter, type Ref } from 'vue';
import type { LayoutSettings, AdminLayoutMode } from '@nds/shell/layout';
import type { LayoutExtConfig, OpenTabItem } from '@nds/shell/layout-controller';
import type { NavigationView } from '@nds/shell/navigation';

export type AdminThemeMode = 'light' | 'dark';
export type AdminThemePreference = AdminThemeMode | 'auto';
export interface AdminSettings extends LayoutSettings {
  mode: AdminThemePreference;
  sideMode: AdminThemeMode;
  brandTheme: string;
}
export interface AdminShellState extends Readonly<AdminSettings> {
  readonly presetId: string;
  readonly resolvedMode: AdminThemeMode;
  readonly resolvedSideMode: AdminThemeMode;
  readonly resolvedSidebarCompact: boolean;
  readonly layoutExt: Readonly<LayoutExtConfig>;
  readonly settingDrawerVisible: boolean;
  readonly settingsEnabled?: boolean;
  readonly tabs: readonly OpenTabItem[];
  readonly persistenceCoordination?: 'origin-lock' | 'single-tab';
  readonly persistenceError?: string;
}
export interface AdminNavigationView extends NavigationView {
  readonly homePath: string;
  readonly breadcrumbs: readonly string[];
}
export interface AdminBrand {
  readonly label: string;
  readonly light: string;
  readonly dark: string;
  readonly compact: string;
}
/** Trusted host composable; returns a verified Blob URL or the supplied local fallback. */
export type AdminImageAsset = (
  id: MaybeRefOrGetter<string>,
  local: MaybeRefOrGetter<string>
) => { readonly src: Readonly<Ref<string>>; useLocal(): void };
interface HeaderCommand { readonly tooltip: string; run(): void }
export interface AdminChrome {
  readonly brand: AdminBrand;
  readonly useImageAsset?: AdminImageAsset;
  readonly versionText: string;
  readonly footerText: string;
  readonly settingsHint?: string;
  readonly user: {
    readonly name: string;
    readonly options: readonly { content: string; value: string }[];
    select(value: string): void;
  };
  readonly commands: {
    readonly messages?: HeaderCommand & { readonly count: number };
    readonly repository?: HeaderCommand;
    readonly help?: HeaderCommand;
    readonly language?: HeaderCommand;
    readonly screen?: HeaderCommand;
    readonly assistant?: HeaderCommand;
  };
  readonly brandColors: readonly string[];
  readonly recommendedThemes: readonly { id: string; label: string; color: string; mode: AdminThemePreference }[];
}
export interface AdminShellActions {
  setLayout(mode: AdminLayoutMode): void | Promise<boolean> | undefined;
  applyStyleConfig(patch: Partial<AdminSettings>, options?: { immediate?: boolean; persist?: boolean }): Promise<boolean>;
  setThemeMode(mode: AdminThemePreference): void | Promise<boolean>;
  setBrandTheme(color: string, immediate?: boolean): void | Promise<boolean> | undefined;
  setSettingDrawerVisible(visible: boolean): void;
  toggleSidebarCompact(): void;
  closeTab(path: string): void;
  reorderTabs(tabs: OpenTabItem[]): void;
  exportStyleConfigJson(): string;
  resetStyleConfig(): Promise<boolean>;
}
export interface AdminShellProps {
  readonly state: AdminShellState;
  readonly navigation: AdminNavigationView;
  readonly chrome: AdminChrome;
  readonly actions: AdminShellActions;
  readonly themeStyle?: CSSProperties;
}
const key: InjectionKey<Readonly<AdminShellProps>> = Symbol('nds-admin-shell');
export function provideAdminShell(props: Readonly<AdminShellProps>) { provide(key, props); }
export function useAdminShell() {
  const ctx = inject(key);
  if (!ctx) throw new Error('Admin Shell context is missing');
  return ctx;
}
