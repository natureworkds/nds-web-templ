import path from 'node:path';
import type { ComponentResolver } from 'unplugin-vue-components';
import { uiComponents } from './whitelist';
import { defaultUiLibrary } from './default';
export function resolveUiLibrary(value = process.env.UI_LIB ?? defaultUiLibrary) {
  if (value !== 'naive' && value !== 'antd') throw new Error('Unsupported UI_LIB: ' + value);
  return value;
}
export function uiAdapterPath(root: string) {
  return path.resolve(root, 'src/ui-libs', resolveUiLibrary(), 'index.ts');
}
export function uiResolver(): ComponentResolver {
  const allowed = new Set<string>(uiComponents);
  return {
    type: 'component',
    resolve(name) {
      if (allowed.has(name)) return { name, from: 'virtual:ui-adapter' };
      if (/^N[A-Z]/u.test(name)) throw new Error('UI component is outside the V1 contract: ' + name);
    }
  };
}
