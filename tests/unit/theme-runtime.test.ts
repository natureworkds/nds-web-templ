import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ref } from 'vue';
import { defaultAdminTheme } from '@nds/theme-core';
import { createAdminThemeState, profileKey, replaceProfileBrand } from '@nds/theme-runtime/vue';
import { createStorageCoordinator, ThemePersistenceCancelled } from '@nds/theme-runtime/persistence';
import { resolveThemeAppId, buildThemeStorageKey } from '../../src/theme/storage';

test('Runtime draft retains starting fingerprint across synchronization of committed state', () => {
  const brand = ref('#0052D9');
  const state = createAdminThemeState(brand);
  state.begin();
  const base = state.draftBase.value;
  assert.equal(base, profileKey(defaultAdminTheme()));
  assert.equal(state.change({ brandInput: '#0894FA' }), true);
  const revision = state.revision.value;
  state.syncSaved(defaultAdminTheme('#E34D59'));
  brand.value = '#E34D59';
  assert.equal(state.draftBase.value, base);
  assert.equal(state.draft.value?.brandInput, '#0894FA');
  assert.equal(state.revision.value, revision);
  assert.equal(state.dirty.value, true);
  state.cancel();
  assert.equal(state.draftBase.value, null);
  assert.equal(state.effective.value.brandInput, '#E34D59');
});

test('Runtime brand update preserves semantically unrelated profile overrides', () => {
  const p = { ...defaultAdminTheme(), overrides: { '--td-brand-color-1': '#FFFFFF', '--td-size-4': '8px' } };
  assert.deepEqual(replaceProfileBrand(p, '#0894FA')?.overrides, { '--td-size-4': '8px' });
  assert.equal(replaceProfileBrand(null, '#0894FA'), null);
});

test('Fallback coordinator orders same-key operations and rejects obsolete scope', async () => {
  const c = createStorageCoordinator(undefined);
  // Node has no origin locks; explicit fake confirms order without browser.
  assert.equal(c.coordination, 'single-tab');
  const trace: number[] = [];
  let current = true;
  const a = c.run('k', () => true, () => { trace.push(1); current = false; });
  const b = c.run('k', () => current, () => trace.push(2));
  const d = c.run('k', () => true, () => trace.push(3));
  await a;
  await assert.rejects(b, ThemePersistenceCancelled);
  await d;
  assert.deepEqual(trace, [1,3]);
});

test('Stable explicit app ID survives display title changes; legacy title fallback unchanged', () => {
  assert.equal(resolveThemeAppId(undefined, 'Legacy Title'), 'Legacy Title');
  assert.equal(buildThemeStorageKey(resolveThemeAppId('stable','Old'), 'alice', '/portal'),
    buildThemeStorageKey(resolveThemeAppId('stable','New'), 'alice', '/portal'));
  assert.notEqual(buildThemeStorageKey('stable','alice','/portal'), buildThemeStorageKey('stable','bob','/portal'));
});
