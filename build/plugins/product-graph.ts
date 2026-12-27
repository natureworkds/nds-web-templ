import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import type { Plugin } from 'vite';

/** Opt-in build audit. Records emitted code, not merely source-import candidates. */
export function createProductGraphAudit(reportPath: string, projectRoot: string): Plugin {
  const output = resolve(reportPath);
  const root = resolve(projectRoot);
  function normalize(id: string): string {
    if (!isAbsolute(id)) return id.replaceAll('\\', '/');
    return relative(root, id).replaceAll('\\', '/');
  }
  return {
    name: 'nds-product-graph-audit',
    apply: 'build',
    generateBundle(_options, bundle) {
      const chunks = Object.values(bundle).flatMap(item => item.type === 'chunk' ? [{
        file: item.fileName,
        entry: item.isEntry,
        imports: item.imports,
        dynamicImports: item.dynamicImports,
        modules: Object.entries(item.modules).map(([id, info]) => {
          const module = this.getModuleInfo(id);
          return {
            id: normalize(id),
            renderedLength: info.renderedLength,
            importers: (module?.importers ?? []).map(normalize),
            dynamicImporters: (module?.dynamicImporters ?? []).map(normalize)
          };
        })
      }] : []);
      mkdirSync(dirname(output), { recursive: true });
      writeFileSync(output, JSON.stringify({ chunks }, null, 2) + '\n');
    }
  };
}
