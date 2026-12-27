import { inject, provide, shallowRef, ref, watch, toValue, nextTick, onScopeDispose, type InjectionKey, type ShallowRef, type MaybeRefOrGetter } from 'vue';
import { createAssetResolver, type AssetResolver, type AssetPolicy, type AssetResolverOptions } from './assets.js';

const scopeKey: InjectionKey<ShallowRef<AssetResolver | null>> = Symbol('nds-asset-scope');

/** One resolver per active scope. Local/inactive scopes never request remote resources. */
export function provideThemeAssetScope(policy: AssetPolicy, scope: () => string | null, options?: AssetResolverOptions) {
  const resolver = shallowRef<AssetResolver | null>(null);
  const brandFontLoaded = ref(false);
  function release() {
    resolver.value?.dispose();
    resolver.value = null;
    brandFontLoaded.value = false;
  }
  watch(scope, async (active, _, onCleanup) => {
    let live = true;
    onCleanup(() => { live = false; });
    // Cancel old scope synchronously; wait for the host to close obsolete consumers
    // before exposing a fresh resolver, so they cannot start new-scope requests.
    release();
    if (active === null || policy.mode === 'local') return;
    await nextTick();
    if (!live) return;
    const current = createAssetResolver(policy, options);
    resolver.value = current;
    const loaded = await current.loadBrandFont();
    if (resolver.value === current) brandFontLoaded.value = loaded;
  }, { immediate: true, flush: 'sync' });
  onScopeDispose(release);
  provide(scopeKey, resolver);
  return { brandFontLoaded };
}

export function useThemeAssetUrl(id: MaybeRefOrGetter<string>, local: MaybeRefOrGetter<string>) {
  const resolver = inject(scopeKey, null);
  const src = ref(toValue(local));
  const useLocal = () => { src.value = toValue(local); };
  watch([() => toValue(id), () => toValue(local), () => resolver?.value], async ([key, fallback, current], _, onCleanup) => {
    let live = true;
    onCleanup(() => { live = false; });
    src.value = fallback;
    if (!current) return;
    const value = await current.image(key);
    if (live && value) src.value = value;
  }, { immediate: true, flush: 'sync' });
  return { src, useLocal };
}
