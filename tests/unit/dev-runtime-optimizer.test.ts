import assert from 'node:assert/strict';
import test from 'node:test';
import type { UserConfig } from 'vite';
import { configureDevRuntimeOptimizer, protectAeRuntime } from '../../build/plugins/dev-runtime-optimizer';

test('Development optimizer keeps AE boot and all runtime entry points unbundled without disabling dependency optimization', () => {
  const ae = 'quasar-app-extension-nds-request-api';
  const config: UserConfig = {
    optimizeDeps: { entries: 'index.html', include: ['vue', ae + '/quasar/boot', 'host > ' + ae + '/auth'], exclude: ['existing'] }
  };
  configureDevRuntimeOptimizer(config);
  assert.deepEqual(config.optimizeDeps?.include, ['vue']);
  assert.deepEqual(config.optimizeDeps?.entries, ['index.html', 'src/**/*.{ts,tsx,vue}']);
  for (const entry of [ae, ae + '/quasar/boot', ae + '/quasar', ae + '/auth', 'existing'])
    assert.ok(config.optimizeDeps?.exclude?.includes(entry));
  assert.equal(config.optimizeDeps?.noDiscovery, undefined);
  assert.equal(config.optimizeDeps?.ignoreOutdatedRequests, undefined);
  const resolved = { include: ['vue', ae, ae + '/core'], exclude: ['shared-exclusion'] };
  protectAeRuntime(resolved);
  assert.deepEqual(resolved.include, ['vue']);
  assert.ok(resolved.exclude.includes(ae + '/quasar/boot'));
  assert.ok(resolved.exclude.includes('shared-exclusion'));
});
