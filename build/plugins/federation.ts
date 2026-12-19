import { federation } from '@module-federation/vite';

/**
 * 按 ADR-0003 锁定 5 项共享单例；
 * 严禁将 @tdesign-vue-next/chat 加入 shared，以保证首屏零加载（R10）。
 */
export const SHARED_SINGLETONS = {
  vue: { singleton: true, requiredVersion: '^3.5.0' },
  pinia: { singleton: true, requiredVersion: '^3.0.0' },
  'vue-router': { singleton: true, requiredVersion: '^5.0.0' },
  'tdesign-vue-next': { singleton: true, requiredVersion: '^1.21.0' },
  '@nds/plugin-sdk': { singleton: true, requiredVersion: '^3.0.0' }
};

export function createHostFederationPlugin() {
  return federation({
    name: 'nds_web_templ_host',
    dts: false,
    manifest: false,
    remotes: {},
    shared: SHARED_SINGLETONS
  });
}
