import { ref, type Ref } from 'vue';
import type { ThemeModePreference, ResolvedThemeMode } from '@nds/theme-core/model';

export function createSystemThemeMode(
  preference: Ref<ThemeModePreference>,
  onChange: () => void,
  onListenerCount: (delta: number) => void = () => {},
  win = typeof window === 'undefined' ? undefined : window
) {
  const query = '(prefers-color-scheme: dark)';
  const systemMode = ref<ResolvedThemeMode>(win?.matchMedia?.(query).matches ? 'dark' : 'light');
  let media: MediaQueryList | null = null;
  function onMediaChange(event: MediaQueryListEvent) {
    systemMode.value = event.matches ? 'dark' : 'light';
    onChange();
  }
  function dispose() {
    if (!media) return;
    media.removeEventListener('change', onMediaChange);
    media = null;
    onListenerCount(-1);
  }
  function sync() {
    if (preference.value !== 'auto') { dispose(); return; }
    if (media || !win?.matchMedia) return;
    media = win.matchMedia(query);
    systemMode.value = media.matches ? 'dark' : 'light';
    media.addEventListener('change', onMediaChange);
    onListenerCount(1);
  }
  return { systemMode, sync, dispose };
}
