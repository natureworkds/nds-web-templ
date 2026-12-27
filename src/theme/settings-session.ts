import { onScopeDispose, ref } from 'vue';
import { ThemePersistenceCancelled } from '@nds/theme-runtime/persistence';
import type { ThemeSettingsSnapshot, ThemeStorageAdapter } from './storage';

/** Host bridge: the runtime coordinates writes, this owns application/user scope and reloads consumed state. */
export function createSettingsSession(storage: ThemeStorageAdapter, reconcile: () => void) {
  const activeUserId = ref('guest');
  const persistenceError = ref('');
  let epoch = 0;
  let pending = 0;
  let disposed = false;
  function current(token: number) { return !disposed && token === epoch; }
  function beginScope(userId?: string | null) {
    epoch += 1;
    pending = 0;
    persistenceError.value = '';
    activeUserId.value = userId?.trim() || 'guest';
  }
  function onStorageChange(event: StorageEvent) {
    if (disposed || pending) return;
    try {
      if (event.storageArea === window.localStorage && (event.key === null || event.key === storage.key(activeUserId.value))) reconcile();
    } catch { /* Storage access unavailable; hydration retains existing state. */ }
  }
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorageChange);
  onScopeDispose(() => {
    disposed = true;
    epoch += 1;
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorageChange);
  });
  async function update(
    transform: (latest: ThemeSettingsSnapshot) => ThemeSettingsSnapshot | null,
    guard: () => boolean = () => true
  ) {
    const token = epoch;
    const user = activeUserId.value;
    pending += 1;
    persistenceError.value = '';
    try {
      await storage.update(user, () => current(token) && guard(), transform);
      return current(token);
    } catch (error) {
      if (current(token) && !(error instanceof ThemePersistenceCancelled)) {
        persistenceError.value = error instanceof Error && error.message === 'Theme draft conflict'
          ? '其他标签页已修改主题，请关闭后重新编辑；当前草稿仍保留。'
          : '无法写入浏览器存储，设置未保存。';
      }
      throw error;
    } finally {
      if (current(token)) {
        pending -= 1;
        if (!pending) reconcile();
      }
    }
  }
  return { activeUserId, persistenceError, beginScope, current, token: () => epoch, hasPending: () => pending > 0, update };
}
