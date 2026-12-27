import { computed, toValue, type MaybeRefOrGetter } from 'vue';
import { useAdminShell } from './context';

export function useAdminImageAsset(id: MaybeRefOrGetter<string>, local: MaybeRefOrGetter<string>) {
  const { chrome } = useAdminShell();
  const resolved = chrome.useImageAsset?.(id, local);
  // Shell never fetches a resource or accepts a remote URL from navigation.
  // The trusted host adapter supplies a validated Blob; ordinary consumers stay local.
  const src = computed(() => {
    const value = resolved?.src.value;
    return value?.startsWith('blob:') ? value : toValue(local);
  });
  return { src, useLocal: () => resolved?.useLocal() };
}
