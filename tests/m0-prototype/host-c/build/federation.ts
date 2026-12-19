import { federation } from '@module-federation/vite';

export const SHARED_SINGLETONS = {
  vue: { singleton: true, requiredVersion: '^3.5.0' },
  pinia: { singleton: true, requiredVersion: '^3.0.0' },
  'vue-router': { singleton: true, requiredVersion: '^5.0.0' },
  'tdesign-vue-next': { singleton: true, requiredVersion: '^1.21.0' },
  '@nds/plugin-sdk': { singleton: true, requiredVersion: '^3.0.0-m0.1' }
};

export function createHostFederationPlugin() {
  return federation({
    name: 'nds_host_c',
    dts: false,
    manifest: false,
    remotes: {},
    shared: SHARED_SINGLETONS
  });
}
