import type { UserConfig } from 'vite';

const AE = 'quasar-app-extension-nds-request-api';
const AE_ENTRIES = [AE, ...['core', 'generated', 'auth', 'sse', 'ws', 'quasar', 'quasar/boot'].map(name => `${AE}/${name}`)];
const unique = (values: string[]) => [...new Set(values)];

export function protectAeRuntime(deps: NonNullable<UserConfig['optimizeDeps']>) {
  const isAeEntry = (entry: string) => entry.split('>').some(part => {
    const id = part.trim();
    return id === AE || id.startsWith(AE + '/');
  });
  deps.include = (deps.include ?? []).filter(entry => !isAeEntry(entry));
  deps.exclude = unique([...(deps.exclude ?? []), ...AE_ENTRIES]);
}

/** Dev-only: never let the optimizer embed host runtime-config inside AE's
 * boot bundle. Scan authored app entry points before serving the cold MF
 * bootstrap so newly discovered dependencies do not invalidate it mid-load. */
export function configureDevRuntimeOptimizer(config: UserConfig) {
  const deps = (config.optimizeDeps ??= {});
  const entries = Array.isArray(deps.entries) ? deps.entries : [deps.entries ?? 'index.html'];
  deps.entries = unique([...entries, 'src/**/*.{ts,tsx,vue}']);
  protectAeRuntime(deps);
  config.plugins ??= [];
  config.plugins.push({
    name: 'nds-dev-runtime-optimizer',
    apply: 'serve',
    enforce: 'post',
    configResolved(resolved) {
      // Federation may append includes during its config hook. Reapply these
      // narrow exclusions only after the other plugins resolve dev config.
      protectAeRuntime(resolved.optimizeDeps);
    }
  });
}
