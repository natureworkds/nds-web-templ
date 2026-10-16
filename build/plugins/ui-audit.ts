import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { resolveUiLibrary } from '../../src/ui-libs/resolver';
export function uiDependencyAudit(): Plugin {
  const selected = resolveUiLibrary();
  return {
    name: 'nds-ui-dependency-audit',
    generateBundle(_options, bundle) {
      const modules = Object.values(bundle)
        .flatMap(item => (item.type === 'chunk' ? Object.keys(item.modules) : []))
        .map(id => id.replaceAll('\\', '/'));
      const libraries = {
        naive: modules.filter(id => /\/naive-ui\//u.test(id)),
        antd: modules.filter(id => /\/ant-design-vue\//u.test(id))
      };
      const other = selected === 'naive' ? 'antd' : 'naive';
      const directory = path.resolve('.workbuddy/verification');
      mkdirSync(directory, { recursive: true });
      writeFileSync(
        path.join(directory, 'ui-' + selected + '.json'),
        JSON.stringify(
          {
            selected,
            oppositeLibraryModules: libraries[other].length,
            libraryModuleCounts: { naive: libraries.naive.length, antd: libraries.antd.length },
            largestModules: Object.values(bundle)
              .flatMap(item =>
                item.type === 'chunk'
                  ? Object.entries(item.modules).map(([id, info]) => ({
                      id: id.replaceAll('\\', '/').replace(process.cwd().replaceAll('\\', '/'), '[project]'),
                      chunk: item.fileName,
                      renderedLength: info.renderedLength
                    }))
                  : []
              )
              .sort((a, b) => b.renderedLength - a.renderedLength)
              .slice(0, 40),
            modules: modules.map(id => id.replace(process.cwd().replaceAll('\\', '/'), '[project]')),
            assets: Object.values(bundle).map(item => ({ fileName: item.fileName, type: item.type }))
          },
          null,
          2
        )
      );
      if (libraries[other].length) this.error('Unselected UI library entered bundle: ' + other);
    }
  };
}
