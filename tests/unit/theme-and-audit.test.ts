import assert from 'node:assert/strict';
import test from 'node:test';
import { checkUiAuditSource } from '../../build/plugins/ui-audit';
import { DEFAULT_STYLE_CONFIG } from '../../src/config/style';
import { buildThemeCssText, generateBrandColorTokens } from '../../src/theme/color';
import { buildThemeStorageKey, sanitizeStyleConfig } from '../../src/theme/storage';

test('Theme storage: sanitizes corrupted payload, unknown layout/mode enums, and isolates user keys', () => {
  assert.deepEqual(sanitizeStyleConfig(null), DEFAULT_STYLE_CONFIG);
  assert.deepEqual(sanitizeStyleConfig('corrupted'), DEFAULT_STYLE_CONFIG);

  const sanitized = sanitizeStyleConfig({
    mode: 'neon-invalid',
    layout: 'double-column',
    brandTheme: 'not-a-hex',
    showHeader: false,
    showFooter: 'yes'
  });
  assert.equal(sanitized.mode, DEFAULT_STYLE_CONFIG.mode);
  assert.equal(sanitized.layout, DEFAULT_STYLE_CONFIG.layout);
  assert.equal(sanitized.brandTheme, DEFAULT_STYLE_CONFIG.brandTheme);
  assert.equal(sanitized.showHeader, false);
  assert.equal(sanitized.showFooter, DEFAULT_STYLE_CONFIG.showFooter);

  assert.equal(buildThemeStorageKey('nds', 'alice'), 'nds:theme:nds:__root__:alice');
  assert.equal(buildThemeStorageKey('nds', 'alice', '/sub-app/'), 'nds:theme:nds:sub-app:alice');
  assert.notEqual(
    buildThemeStorageKey('nds', 'alice', '/'),
    buildThemeStorageKey('nds', 'alice', '/root/'),
    'Root path / and /root/ must never collide'
  );
  assert.notEqual(
    buildThemeStorageKey('app-a', 'alice', '/'),
    buildThemeStorageKey('app-b', 'alice', '/'),
    'Different apps on same origin must use isolated keys'
  );
  const paths = ['/', '/root/', '/__root__/', '/%5F_root__/'];
  assert.equal(new Set(paths.map(path => buildThemeStorageKey('nds', 'alice', path))).size, paths.length);
  assert.equal(buildThemeStorageKey('nds', ''), 'nds:theme:nds:__root__:guest');
  assert.equal(buildThemeStorageKey('nds', null), 'nds:theme:nds:__root__:guest');
});

test('Theme color engine: generates 10-step tvision-color tokens scoped away from ScreenShell', () => {
  const light = generateBrandColorTokens('#00A870', 'light');
  assert.equal(light.brandColor, '#00A870');
  assert.equal(light.tokens['--td-brand-color'], '#00A870');
  for (let i = 1; i <= 10; i += 1) {
    assert.match(light.tokens[`--td-brand-color-${i}`], /^#[0-9a-fA-F]{6}$/);
  }

  const css = buildThemeCssText('#00A870', 'light');
  assert.ok(css.includes(":root:not([data-active-shell='screen'])"), 'CSS variables must not pollute ScreenShell');
  assert.ok(css.includes('--td-brand-color: #00A870;'));
});

test('ui-audit: rejects :deep(.t-*) in src/layouts/, src/pages/dashboard/, and src/theme/', () => {
  const badCss = '<style scoped> :deep(.t-button) { color: red; } </style>';
  assert.throws(() => checkUiAuditSource(badCss, '/repo/src/layouts/admin/AdminHeader.vue'), /ui-audit/);
  assert.throws(() => checkUiAuditSource(badCss, '/repo/src/pages/dashboard/base/TopPanel.vue'), /ui-audit/);
  assert.throws(() => checkUiAuditSource(badCss, '/repo/src/theme/custom.less'), /ui-audit/);
  assert.doesNotThrow(() => checkUiAuditSource('<style scoped>.card { padding: 16px; }</style>', '/repo/src/pages/dashboard/base/TopPanel.vue'));
});
