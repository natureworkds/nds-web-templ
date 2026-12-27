import { computed } from 'vue';
import { useThemeEditorSession } from '@nds/theme-runtime/vue';
import { compileAdminTokens } from '@nds/theme-core';
import { describeAdminToken } from '@nds/theme-core';
import type { AdminThemeProfile } from '@nds/theme-core';

export function useStudio() {
  const editor = useThemeEditorSession();
  const profile = computed(() => editor.adminTheme.effective);
  const tokens = computed(() => compileAdminTokens(profile.value, editor.resolvedMode));
  const describe = (key: string) => describeAdminToken(tokens.value, key);
  const value = (key: string) => describe(key).value ?? '';
  const change = (patch: Partial<AdminThemeProfile>) => editor.adminTheme.change(patch);
  const setTokens = (patch: Record<string, string>, extra: Partial<AdminThemeProfile> = {}) =>
    change({ ...extra, overrides: { ...profile.value.overrides, ...patch } });
  function clearTokens(prefix: string, extra: Partial<AdminThemeProfile> = {}) {
    const overrides = Object.fromEntries(
      Object.entries(profile.value.overrides).filter(([key]) => !key.startsWith(prefix))
    );
    return change({ ...extra, overrides });
  }
  const attach = () => document.querySelector<HTMLElement>('.theme-studio') ?? document.body;
  return { editor, profile, tokens, describe, value, change, setTokens, clearTokens, attach };
}
