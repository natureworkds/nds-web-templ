import { computed } from 'vue';
import { useLayoutStore } from '../../../stores/layout';
import { compileAdminTokens } from '@nds/theme-core';
import { describeAdminToken } from '@nds/theme-core';
import type { AdminThemeProfile } from '@nds/theme-core';

export function useStudio() {
  const layout = useLayoutStore();
  const profile = computed(() => layout.adminTheme.effective);
  const tokens = computed(() => compileAdminTokens(profile.value, layout.resolvedMode));
  const describe = (key: string) => describeAdminToken(tokens.value, key);
  const value = (key: string) => describe(key).value ?? '';
  const change = (patch: Partial<AdminThemeProfile>) => layout.adminTheme.change(patch);
  const setTokens = (patch: Record<string, string>, extra: Partial<AdminThemeProfile> = {}) =>
    change({ ...extra, overrides: { ...profile.value.overrides, ...patch } });
  function clearTokens(prefix: string, extra: Partial<AdminThemeProfile> = {}) {
    const overrides = Object.fromEntries(
      Object.entries(profile.value.overrides).filter(([key]) => !key.startsWith(prefix))
    );
    return change({ ...extra, overrides });
  }
  const attach = () => document.querySelector<HTMLElement>('.theme-studio') ?? document.body;
  return { layout, profile, tokens, describe, value, change, setTokens, clearTokens, attach };
}
