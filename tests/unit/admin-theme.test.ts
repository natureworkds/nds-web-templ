import assert from 'node:assert/strict';
import test from 'node:test';
import { compileAdminTokens, exportAdminThemeCss, resolveToken } from '../../src/theme/admin-compiler';
import { defaultAdminTheme, parseAdminThemeJson, presetAdminTheme } from '../../src/theme/admin-profile';
import { getDashboardChartPalette } from '../../src/theme/color';
import { parseProductKind } from '../../src/config/product';

test('Admin profile: strict versioned JSON rejects arbitrary CSS, wrong version and invalid bounds', () => {
  const profile = defaultAdminTheme('#E34D59');
  assert.deepEqual(parseAdminThemeJson(JSON.stringify(profile)), profile);
  for (const bad of [
    { ...profile, schemaVersion: 3 },
    { ...profile, overrides: { '--td-gray-color-1': 'red; } body { display:none' } },
    { ...profile, overrides: { '--unknown': '12px' } },
    { ...profile, brandInput: 'red; } body { display:none' },
    { ...profile, density: 1000 },
    { ...profile, fontFamily: 'url(https://example.com)' },
    { ...profile, radius: -1 },
    { ...profile, fontDelta: 4.1 },
    { ...profile, extraCss: '.screen { color:red }' }
  ])
    assert.throws(() => parseAdminThemeJson(JSON.stringify(bad)));
  assert.throws(() => parseAdminThemeJson(' '.repeat(65537)));
});

test('Admin compiler: official presets and two mode values; custom categories and charts share tokens', () => {
  const preset = presetAdminTheme('tencent-cloud');
  const light = compileAdminTokens(preset, 'light');
  assert.equal(resolveToken(light, '--td-brand-color'), '#006eff');
  assert.equal(resolveToken(light, '--td-radius-medium'), '0px');
  assert.equal(resolveToken(light, '--td-font-size-body-medium'), '12px');
  assert.equal(resolveToken(light, '--td-comp-size-m'), '30px');
  assert.equal(resolveToken(light, '--td-bg-color-page'), '#ebeef2');
  const custom = {
    ...preset,
    fontDelta: 2,
    radius: 12,
    shadow: 'none' as const,
    density: 120,
    neutralLinked: true,
    error: '#FF0000',
    brandInput: '#E34D59',
    brandStrategy: 'retain-input' as const
  };
  for (const mode of ['light', 'dark'] as const) {
    const compiled = compileAdminTokens(custom, mode);
    assert.equal(resolveToken(compiled, '--td-radius-medium'), '12px');
    assert.equal(resolveToken(compiled, '--td-font-size-body-medium'), '14px');
    assert.equal(resolveToken(compiled, '--td-comp-size-m'), '36px');
    assert.equal(resolveToken(compiled, '--td-shadow-1'), 'none');
    assert.notEqual(
      resolveToken(compiled, '--td-gray-color-1'),
      resolveToken(compileAdminTokens(preset, mode), '--td-gray-color-1')
    );
    assert.equal(
      getDashboardChartPalette(custom.brandInput, mode, custom).primary,
      resolveToken(compiled, '--td-brand-color')
    );
  }
  assert.equal(resolveToken(compileAdminTokens(custom, 'light'), '--td-brand-color'), '#e34d59');
  assert.equal(
    resolveToken(compileAdminTokens({ ...custom, brandStrategy: 'recommended' }, 'light'), '--td-brand-color'),
    '#d74753'
  );
  const css = exportAdminThemeCss(custom);
  assert.equal((css.match(/:root\[data-active-shell='admin'\]\[theme-mode='/g) ?? []).length, 2);
  assert.ok(css.includes("theme-mode='light'") && css.includes("theme-mode='dark'"));
  assert.doesNotMatch(css, /@import|url\(/i);
  assert.ok(css.includes("[data-active-shell='admin'] .t-button"));
  assert.equal(resolveToken({ '--td-x': 'var(--td-y)', '--td-y': 'var(--td-x)' }, '--td-x'), undefined);
});

test('Product configuration supports three explicit build profiles', () => {
  assert.equal(parseProductKind(undefined), 'hybrid');
  for (const value of ['admin', 'screen', 'hybrid']) assert.equal(parseProductKind(value), value);
  assert.throws(() => parseProductKind('other'));
});

test('Profile storage: legacy records and atomic extension remain app/base/user scoped', async () => {
  const { createLocalThemeStorage, buildThemeStorageKey } = await import('../../src/theme/storage');
  const { DEFAULT_STYLE_CONFIG } = await import('../../src/config/style');
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const map = new Map<string, string>();
  let fail = false;
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key: string) => map.get(key) ?? null,
        setItem: (key: string, value: string) => {
          if (fail) throw new Error('quota');
          map.set(key, value);
        },
        removeItem: (key: string) => map.delete(key)
      }
    }
  });
  try {
    const adapter = createLocalThemeStorage('app', '/portal');
    const key = buildThemeStorageKey('app', 'alice', '/portal');
    map.set(key, JSON.stringify({ ...DEFAULT_STYLE_CONFIG, brandTheme: '#E34D59' }));
    assert.deepEqual(adapter.load('alice'), {
      style: { ...DEFAULT_STYLE_CONFIG, brandTheme: '#E34D59' },
      adminTheme: null
    });
    const profile = { ...presetAdminTheme('tencent-cloud'), radius: 12 };
    assert.equal(adapter.save({ ...DEFAULT_STYLE_CONFIG, brandTheme: profile.brandInput }, 'alice', profile), true);
    assert.equal(map.size, 1);
    assert.deepEqual(adapter.load('alice').adminTheme, profile);
    assert.equal(adapter.load('bob').adminTheme, null);
    assert.equal(createLocalThemeStorage('app', '/').load('alice').adminTheme, null);
    fail = true;
    assert.equal(adapter.save(DEFAULT_STYLE_CONFIG, 'alice', defaultAdminTheme()), false);
    assert.deepEqual(adapter.load('alice').adminTheme, profile);
    fail = false;
    adapter.clear('alice');
    assert.equal(adapter.load('alice').adminTheme, null);
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});
