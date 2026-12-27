import { computed, ref, type Ref } from 'vue';
import { adminThemeSchema, defaultAdminTheme, type AdminThemeProfile } from '@nds/theme-core';

// Key order is not a theme change (notably after a JSON round trip).
export function profileKey(profile: AdminThemeProfile) {
  return JSON.stringify(profile, (_key, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map(key => [key, value[key]])
        )
      : value
  );
}

export function createAdminThemeState(brand: Ref<string>) {
  const saved = ref<AdminThemeProfile | null>(null);
  const draft = ref<AdminThemeProfile | null>(null);
  const history = ref<AdminThemeProfile[]>([]);
  const revision = ref(0);
  const draftBase = ref<string | null>(null);
  const committed = computed(() => ({ ...(saved.value ?? defaultAdminTheme(brand.value)), brandInput: brand.value }));
  const effective = computed(() => draft.value ?? committed.value);
  const dirty = computed(() => Boolean(draft.value && profileKey(draft.value) !== profileKey(committed.value)));
  const savedProfile = computed(() => (saved.value ? { ...saved.value, brandInput: brand.value } : null));

  function load(profile: AdminThemeProfile | null) {
    cancel();
    saved.value = profile;
  }

  function begin() {
    if (!draft.value) {
      draftBase.value = profileKey(committed.value);
      draft.value = { ...effective.value };
      revision.value += 1;
    }
  }

  function change(patch: Partial<AdminThemeProfile>) {
    begin();
    const previous = draft.value!;
    const result = adminThemeSchema.safeParse({ ...previous, ...patch });
    if (!result.success) return false;
    if (profileKey(previous) === profileKey(result.data)) return true;
    history.value = [...history.value.slice(-49), previous];
    draft.value = result.data;
    revision.value += 1;
    return true;
  }

  function undo() {
    const previous = history.value.at(-1);
    if (previous) {
      history.value = history.value.slice(0, -1);
      draft.value = previous;
      revision.value += 1;
    }
  }

  function cancel() {
    draft.value = null;
    draftBase.value = null;
    history.value = [];
    revision.value += 1;
  }

  function commit(profile: AdminThemeProfile) {
    saved.value = adminThemeSchema.parse(profile);
    cancel();
  }

  function syncSaved(profile: AdminThemeProfile | null) {
    saved.value = profile;
  }
  function updateSavedBrand(next: string) {
    if (!saved.value || next === brand.value) return;
    saved.value = replaceProfileBrand(saved.value, next);
    revision.value += 1;
  }

  function reset() {
    load(null);
  }

  return {
    effective,
    dirty,
    revision,
    draft,
    draftBase,
    savedProfile,
    history,
    load,
    syncSaved,
    begin,
    change,
    undo,
    cancel,
    commit,
    reset,
    updateSavedBrand
  };
}

/** Preserve non-brand overrides when another settings surface explicitly changes brand. */
export function replaceProfileBrand(profile: AdminThemeProfile | null, next: string): AdminThemeProfile | null {
  if (!profile || profile.brandInput === next) return profile;
  const overrides = Object.fromEntries(
    Object.entries(profile.overrides).filter(([key]) => !key.startsWith('--td-brand-color-'))
  );
  return { ...profile, brandInput: next, brandRegenerated: false, overrides };
}

export { createSystemThemeMode } from "./system-mode.js";

export { provideThemeEditorSession, useThemeEditorSession, type ThemeEditorSession } from "./editor-context.js";
