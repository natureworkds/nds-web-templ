import assert from 'node:assert/strict';
import test from 'node:test';
import { Color } from 'tvision-color';
import {
  formatHexColor,
  compileAdminTokens,
  resolveToken,
  exportAdminThemeCss,
  exportOfficialThemeCss
} from '@nds/theme-core';
import { defaultAdminTheme, presetAdminTheme, parseAdminThemeJson } from '@nds/theme-core';
import baseline from '../../packages/theme-core/src/admin-preset-tokens.json';
import { ALL_PRESET_COLORS } from '@nds/theme-core/official';
import { GRAY_TOKENS } from '@nds/theme-core/official';
import { FONT_SIZE_STEPS, FONT_COLOR_TOKEN_MAP } from '@nds/theme-core/official';
import { RADIUS_TOKEN_LIST, RADIUS_STEP_ARRAY } from '@nds/theme-core/official';
import { ShadowSelectDetail } from '@nds/theme-core/official';
import { SIZE_TOKENS } from '@nds/theme-core/official';
import { splitSelectors } from '../../packages/theme-core/src/admin-css';

test('Official four preset root maps are exactly preserved, including mode-specific aliases', () => {
  for (const id of ['tdesign-default', 'tencent-cloud'] as const)
    for (const mode of ['light', 'dark'] as const) {
      const compiled = compileAdminTokens(presetAdminTheme(id), mode);
      assert.deepEqual(compiled, baseline[id][mode]);
      assert.equal(
        GRAY_TOKENS.filter(k => /^var\(--td-gray-color-\d+\)$/.test(compiled[k] ?? '')).length,
        id === 'tencent-cloud' && mode === 'light' ? 11 : 12
      );
    }
});

test('All 15 official colors plus custom edge cases: preserve complete algorithm grades in both strategies and modes', () => {
  const special = [
    '#1b2f51',
    '#173463',
    '#143975',
    '#103d88',
    '#0d429a',
    '#054bbe',
    '#2667d4',
    '#4582e6',
    '#699ef5',
    '#96bbf8'
  ];
  for (const { value } of [...ALL_PRESET_COLORS, ...['#000000', '#FFFFFF', '#123456'].map(value => ({ value }))])
    for (const retain of [true, false]) {
      const [{ colors, primary }] = Color.getColorGradations({
        colors: [value.toLowerCase()],
        step: 10,
        remainInput: retain
      });
      const p = {
        ...defaultAdminTheme(value),
        brandRegenerated: true,
        brandStrategy: retain ? ('retain-input' as const) : ('recommended' as const)
      };
      for (const mode of ['light', 'dark'] as const) {
        const expected = mode === 'light' ? colors : value === '#0052D9' ? special : [...colors].reverse();
        const actual = compileAdminTokens(p, mode);
        assert.deepEqual(
          Array.from({ length: 10 }, (_, i) => actual['--td-brand-color-' + (i + 1)]),
          expected
        );
        const idx =
          mode === 'light'
            ? value === '#0052D9'
              ? 7
              : (Number.isFinite(primary) ? primary : 6) + 1
            : value === '#0052D9'
              ? 8
              : 6;
        assert.equal(actual['--td-brand-color'], `var(--td-brand-color-${idx})`);
      }
    }
});

test('Neutral link and independent base, all 14 grades, alias edit, recovery and functional colors', () => {
  const p = {
    ...defaultAdminTheme(),
    neutralBase: '#B7C1CE',
    neutralLinked: true,
    success: '#42AA77',
    error: '#E34D59',
    warning: '#FF9900'
  };
  for (const mode of ['light', 'dark'] as const) {
    const tokens = compileAdminTokens(p, mode);
    assert.deepEqual(
      Array.from({ length: 14 }, (_, i) => tokens['--td-gray-color-' + (i + 1)]),
      Color.getNeutralColor('#0052D9')
    );
    for (const key of ['success', 'error', 'warning'] as const) {
      const [{ colors }] = Color.getColorGradations({ colors: [p[key].toLowerCase()], step: 10 });
      assert.deepEqual(
        Array.from({ length: 10 }, (_, i) => tokens[`--td-${key}-color-${i + 1}`]),
        mode === 'light' ? colors : [...colors].reverse()
      );
    }
  }
  const linked = compileAdminTokens({ ...p, overrides: { '--td-gray-color-1': '#abcdef' } }, 'light');
  assert.equal(resolveToken(linked, '--td-bg-color-container-hover'), '#abcdef');
  assert.equal(resolveToken(linked, '--td-bg-color-secondarycontainer'), '#abcdef');
  const [{ colors }] = Color.getColorGradations({ colors: ['#b7c1ce'], step: 14 });
  assert.deepEqual(
    Array.from(
      { length: 14 },
      (_, i) => compileAdminTokens({ ...p, neutralLinked: false }, 'light')['--td-gray-color-' + (i + 1)]
    ),
    colors
  );
});

test('Five font/radius/shadow presets, 16 line heights, text colors and size aliases', () => {
  const p = defaultAdminTheme();
  for (const step of Object.values(FONT_SIZE_STEPS)) {
    const overrides = Object.fromEntries(step.map(x => [x.name, x.value]));
    for (const type of ['plus', 'time'] as const) {
      const value = type === 'plus' ? 8 : 1.5;
      const tokens = compileAdminTokens({ ...p, overrides, lineHeight: { type, value } }, 'light');
      for (const entry of step) {
        assert.equal(tokens[entry.name], entry.value);
        assert.equal(
          tokens[entry.name.replace('font-size', 'line-height')],
          (type === 'plus' ? parseFloat(entry.value) + value : parseFloat(entry.value) * value) + 'px'
        );
      }
    }
  }
  for (const row of RADIUS_STEP_ARRAY) {
    const overrides = Object.fromEntries(row.slice(0, 5).map((v, i) => [RADIUS_TOKEN_LIST[i]!.token, v + 'px']));
    const tokens = compileAdminTokens({ ...p, overrides }, 'dark');
    assert.deepEqual(
      RADIUS_TOKEN_LIST.map(item => tokens[item.token]),
      row.map(v => (typeof v === 'number' ? v + 'px' : v))
    );
  }
  for (let i = 0; i < 5; i++) {
    const list = ShadowSelectDetail[i]!;
    const tokens = compileAdminTokens(
      { ...p, overrides: Object.fromEntries(list.map((v, j) => ['--td-shadow-' + (j + 1), v])) },
      'light'
    );
    assert.deepEqual(
      [1, 2, 3].map(n => tokens['--td-shadow-' + n]),
      list
    );
  }
  const colors = Object.fromEntries(FONT_COLOR_TOKEN_MAP.map(item => [item.name, 'rgba(1, 2, 3, 0.5)']));
  const size = Object.fromEntries(SIZE_TOKENS.map((key, i) => [key, i + 10 + 'px']));
  const tokens = compileAdminTokens({ ...p, overrides: { ...colors, ...size } }, 'light');
  assert.equal(resolveToken(tokens, '--td-comp-size-m'), '19px');
  assert.equal(resolveToken(tokens, '--td-comp-margin-xxxl'), '19px');
  for (const [k, v] of Object.entries(colors)) assert.equal(tokens[k], v);
});

test('Strict legacy migration, scope-safe CSS and original export preserve distinct contracts', () => {
  const { neutralBase, brandRegenerated, overrides, lineHeight, ...old } = defaultAdminTheme();
  const migrated = parseAdminThemeJson(JSON.stringify({ ...old, schemaVersion: 1, radius: 8 }));
  assert.equal(migrated.schemaVersion, 2);
  assert.equal(migrated.radius, 8);
  assert.deepEqual(splitSelectors('.t-a:not(.a, .b), .t-b[data-v="x,y"]'), ['.t-a:not(.a, .b)', '.t-b[data-v="x,y"]']);
  const p = presetAdminTheme('tencent-cloud');
  const admin = exportAdminThemeCss(p);
  const official = exportOfficialThemeCss(p);
  assert.match(admin, /@keyframes nds-admin-tcloud-tree-toggle/);
  assert.doesNotMatch(admin, /@keyframes t-tree-toggle|\.dashboard-overview-card/);
  assert.match(official, /@keyframes t-tree-toggle/);
  assert.match(official, /\.dashboard-overview-card/);
  assert.match(official, /:root, :root\[theme-mode="light"\]/);
  assert.doesNotMatch(official, /data-active-shell/);
});

test('Core display conversion uses the frozen colour algorithm', () => {
  for (const hex of ['#0894FA', '#0052D9', '#FFFFFF'])
    for (const type of ['rgb', 'hsv'] as const)
      assert.equal(formatHexColor(hex, type), Color.colorTransform(hex, 'hex', type).join(','));
});
