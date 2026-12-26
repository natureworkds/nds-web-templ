import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ref } from 'vue';
import { createAdminThemeState } from '../../src/theme/admin-state';
import { ADMIN_THEME_JSON_LIMIT, defaultAdminTheme, presetAdminTheme } from '../../src/theme/admin-profile';
import { createThemeImportGate, exportThemeFile } from '../../src/theme/admin-theme-files';
import { exportAdminThemeCss, exportOfficialThemeCss } from '../../src/theme/admin-compiler';

test('theme file export uses the specified saved or draft profile without mutating state', () => {
  const state = createAdminThemeState(ref('#0052D9'));
  const saved = state.effective.value;
  state.begin();
  assert.equal(state.dirty.value, false);
  state.change(presetAdminTheme('tencent-cloud'));
  const draft = state.effective.value;
  assert.equal(state.dirty.value, true);
  assert.deepEqual(exportThemeFile(draft, 'official-css'), {
    name: 'theme.css',
    text: exportOfficialThemeCss(draft),
    type: 'text/css'
  });
  assert.deepEqual(exportThemeFile(draft, 'nds-css'), {
    name: 'admin.theme.css',
    text: exportAdminThemeCss(draft),
    type: 'text/css'
  });
  assert.deepEqual(JSON.parse(exportThemeFile(draft, 'json').text), draft);
  assert.deepEqual(JSON.parse(exportThemeFile(saved, 'json').text), saved);
  assert.deepEqual(state.effective.value, draft);
  state.undo();
  assert.equal(state.dirty.value, false);
  assert.deepEqual(state.effective.value, saved);
});

test('equal values with differently ordered override keys are not dirty or extra history', () => {
  const state = createAdminThemeState(ref('#0052D9'));
  const profile = { ...defaultAdminTheme(), overrides: { '--td-size-9': '20px', '--td-size-10': '24px' } };
  state.load(profile);
  state.begin();
  const revision = state.revision.value;
  state.change({ overrides: { '--td-size-10': '24px', '--td-size-9': '20px' } });
  assert.equal(state.dirty.value, false);
  assert.equal(state.history.value.length, 0);
  assert.equal(state.revision.value, revision);
  state.change(presetAdminTheme('tencent-cloud'));
  assert.equal(state.dirty.value, true);
  assert.equal(state.history.value.length, 1);
  state.cancel();
  assert.equal(state.dirty.value, false);
  assert.deepEqual(state.effective.value, profile);
});

test('import gate validates size, schema and legacy migration before preparing a ticket', async () => {
  const gate = createThemeImportGate(() => ({ user: 'alice', shell: 'admin', revision: 1, brand: '#0052D9' }));
  const profile = presetAdminTheme('tencent-cloud');
  const valid = await gate.read({ size: 100, text: async () => JSON.stringify(profile) });
  assert.equal(valid.status, 'ready');
  assert.ok(valid.status === 'ready' && gate.isCurrent(valid.ticket));
  assert.deepEqual(valid.status === 'ready' && valid.profile, profile);
  let read = false;
  assert.deepEqual(
    await gate.read({
      size: ADMIN_THEME_JSON_LIMIT + 1,
      text: async () => {
        read = true;
        return '';
      }
    }),
    { status: 'invalid' }
  );
  assert.equal(read, false);
  assert.deepEqual(await gate.read({ size: 20, text: async () => '{"extraCss":"body{}"}' }), { status: 'invalid' });
  const { overrides, neutralBase, brandRegenerated, lineHeight, ...legacy } = profile;
  const v1 = await gate.read({ size: 100, text: async () => JSON.stringify({ ...legacy, schemaVersion: 1 }) });
  assert.ok(v1.status === 'ready');
  assert.equal(v1.profile.schemaVersion, 2);
});

test('late file results and confirmation tickets cannot cross revision/account/shell or cancel boundaries', async () => {
  const context = { user: 'alice', shell: 'admin', revision: 1, brand: '#0052D9' };
  const gate = createThemeImportGate(() => context);
  const profile = JSON.stringify(presetAdminTheme('tencent-cloud'));
  let release!: (value: string) => void;
  const late = gate.read({
    size: 100,
    text: () =>
      new Promise<string>(resolve => {
        release = resolve;
      })
  });
  const newer = await gate.read({ size: 100, text: async () => profile });
  release(profile);
  assert.deepEqual(await late, { status: 'stale' });
  assert.ok(newer.status === 'ready' && gate.isCurrent(newer.ticket));
  context.revision++;
  assert.ok(newer.status === 'ready' && !gate.isCurrent(newer.ticket));
  for (const key of ['user', 'shell', 'brand'] as const) {
    const result = await gate.read({ size: 100, text: async () => profile });
    assert.ok(result.status === 'ready');
    const old = context[key];
    context[key] = 'changed';
    assert.equal(gate.isCurrent(result.ticket), false);
    context[key] = old;
    gate.cancel();
    assert.equal(gate.isCurrent(result.ticket), false);
  }
});
