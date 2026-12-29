import { compatibilityVersion, candidatePackageSpecs } from './candidate.mjs';

export const APP_COPY_FILES = [
    'index.html',
    'quasar.config.ts',
    'uno.config.ts',
    'tsconfig.json',
    'config/directory-policy.json',
    'patches/@quasar__app-vite@3.10.2.patch',
    'vendor/nds-request-api-3.0.0-rc.1.tgz'
  ];

export const APP_WORKSPACE = `packages: []
onlyBuiltDependencies:
  - '@parcel/watcher'
  - esbuild
  - lightningcss
  - rolldown
shamefullyHoist: true
linkWorkspacePackages: false

patchedDependencies:
  '@quasar/app-vite@3.10.2': patches/@quasar__app-vite@3.10.2.patch
`;

export function appPackageManifest({ name, version, candidate }) {
  const packageSpecs = candidatePackageSpecs(candidate);
  return {
    name,
    version,
    private: true,
    type: 'module',
    packageManager: 'pnpm@10.29.2',
    engines: {
      node: '^22.22.0',
      pnpm: '>=10.29.2'
    },
    scripts: {
      dev: 'quasar dev',
      build: 'quasar build',
      'build:plugin': 'vite build -c build/vite.plugin.config.ts && node build/scripts/emit-plugin-manifest.mjs',
      preview: 'vite preview --config build/preview.config.mjs',
      postinstall: 'quasar prepare --silent',
      typecheck: 'vue-tsc --noEmit --skipLibCheck'
    },
    dependencies: {
      ...packageSpecs,
      '@iconify/vue': '5.0.1',
      '@module-federation/runtime': compatibilityVersion(candidate, '@module-federation/runtime'),
      '@tdesign-vue-next/chat': '0.7.0',
      '@vueuse/core': '14.3.0',
      dayjs: '1.11.20',
      echarts: '^6.1.0',
      nprogress: '0.2.0',
      pinia: compatibilityVersion(candidate, 'pinia'),
      quasar: '2.35.0',
      'quasar-app-extension-nds-request-api': 'file:vendor/nds-request-api-3.0.0-rc.1.tgz',
      'tdesign-icons-vue-next': compatibilityVersion(candidate, 'tdesign-icons-vue-next'),
      'tdesign-vue-next': compatibilityVersion(candidate, 'tdesign-vue-next'),
      'tvision-color': compatibilityVersion(candidate, 'tvision-color'),
      vue: compatibilityVersion(candidate, 'vue'),
      'vue-i18n': '11.4.2',
      'vue-router': compatibilityVersion(candidate, 'vue-router'),
      zod: '3.24.4'
    },
    devDependencies: {
      '@module-federation/vite': '1.26.1',
      '@quasar/app-vite': '3.10.2',
      '@tdesign-vue-next/auto-import-resolver': '0.1.8',
      '@types/node': '25.7.0',
      '@types/nprogress': '0.2.3',
      '@vitejs/plugin-vue': '6.0.6',
      less: '4.3.0',
      typescript: '6.0.3',
      unocss: '66.7.0',
      '@unocss/core': '66.7.0',
      '@unocss/preset-mini': '66.7.0',
      'magic-string': '0.30.21',
      unconfig: '7.5.0',
      'unplugin-icons': '23.0.1',
      'unplugin-vue-components': '32.0.0',
      vite: '8.3.4',
      'vue-tsc': '3.2.8'
    },
    pnpm: { overrides: packageSpecs }
  };
}

export function pluginPackageManifest({ id, version, candidate }) {
  const sdkSpecs = candidatePackageSpecs(candidate);
  const resolvedSdkSpec = sdkSpecs['@nds/plugin-sdk'];
  return {
    name: `@nds-plugin/${id}`,
    version,
    private: true,
    type: 'module',
    packageManager: 'pnpm@10.29.2',
    engines: {
      node: '^22.22.0',
      pnpm: '>=10.29.2'
    },
    scripts: {
      dev: 'vite --config playground/vite.config.ts',
      'dev:playground': 'vite --config playground/vite.config.ts',
      build: 'vite build && node scripts/emit-manifest.mjs',
      preview: 'vite preview --outDir dist --host 127.0.0.1',
      typecheck: 'vue-tsc --noEmit'
    },
    peerDependencies: {
      '@nds/plugin-sdk': '^3.0.0',
      pinia: '^3.0.0',
      'tdesign-vue-next': '^1.21.0',
      vue: '^3.5.0',
      'vue-router': '^5.0.0',
      zod: '^3.24.0'
    },
    devDependencies: {
      '@module-federation/vite': '1.26.1',
      '@nds/plugin-sdk': resolvedSdkSpec,
      '@vitejs/plugin-vue': '6.0.6',
      pinia: compatibilityVersion(candidate, 'pinia'),
      'tdesign-vue-next': compatibilityVersion(candidate, 'tdesign-vue-next'),
      typescript: '6.0.3',
      vite: '8.3.4',
      'vue-tsc': '3.2.8',
      vue: compatibilityVersion(candidate, 'vue'),
      'vue-router': compatibilityVersion(candidate, 'vue-router'),
      zod: '3.24.4'
    },
    pnpm: {
      onlyBuiltDependencies: ['esbuild', 'lightningcss', 'rolldown']
    }
  };
}
