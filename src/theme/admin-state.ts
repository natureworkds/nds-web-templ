import { computed, ref, type Ref } from 'vue';
import { adminThemeSchema, defaultAdminTheme, type AdminThemeProfile } from './admin-profile';

export function createAdminThemeState(brand: Ref<string>) {
  const saved = ref<AdminThemeProfile | null>(null);
  const draft = ref<AdminThemeProfile | null>(null);
  const history = ref<AdminThemeProfile[]>([]);
  const effective = computed(
    () => draft.value ?? { ...(saved.value ?? defaultAdminTheme(brand.value)), brandInput: brand.value }
  );
  const savedProfile = computed(() => (saved.value ? { ...saved.value, brandInput: brand.value } : null));

  function load(profile: AdminThemeProfile | null) {
    cancel();
    saved.value = profile;
  }

  function begin() {
    if (!draft.value) draft.value = { ...effective.value };
  }

  function change(patch: Partial<AdminThemeProfile>) {
    begin();
    const previous = draft.value!;
    const result = adminThemeSchema.safeParse({ ...previous, ...patch });
    if (!result.success) return false;
    if (JSON.stringify(previous) === JSON.stringify(result.data)) return true;
    history.value = [...history.value.slice(-49), previous];
    draft.value = result.data;
    return true;
  }

  function undo() {
    const previous = history.value.at(-1);
    if (previous) {
      history.value = history.value.slice(0, -1);
      draft.value = previous;
    }
  }

  function cancel() {
    draft.value = null;
    history.value = [];
  }

  function commit(profile: AdminThemeProfile) {
    saved.value = adminThemeSchema.parse(profile);
    cancel();
  }

  function updateSavedBrand(next: string) {
    if (!saved.value || next === brand.value) return;
    const overrides = Object.fromEntries(
      Object.entries(saved.value.overrides).filter(([key]) => !key.startsWith('--td-brand-color-'))
    );
    saved.value = { ...saved.value, brandInput: next, brandRegenerated: false, overrides };
  }

  function reset() {
    load(null);
  }

  return {
    effective,
    draft,
    savedProfile,
    history,
    load,
    begin,
    change,
    undo,
    cancel,
    commit,
    reset,
    updateSavedBrand
  };
}
