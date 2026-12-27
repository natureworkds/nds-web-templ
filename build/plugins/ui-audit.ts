import type { Plugin } from 'vite';

const FORBIDDEN_IMPORTS = ['naive-ui', 'ant-design-vue', '@elegant-router/vue'];
const DEEP_TD_RE = /:deep\(\s*\.t-/u;
const PROTECTED_DEEP_DIRS = ['/src/layouts/', '/src/pages/dashboard/', '/src/theme/', '/packages/shell/src/admin/'];

export function checkUiAuditSource(code: string, id: string): void {
  const normalizedId = id.replaceAll('\\', '/');
  if (normalizedId.includes('node_modules')) return;
  for (const pkg of FORBIDDEN_IMPORTS) {
    if (code.includes(`'${pkg}'`) || code.includes(`"${pkg}"`)) {
      throw new Error(`[ui-audit] 3.0 禁止引入已移除依赖 "${pkg}" (${id})`);
    }
  }
  const matchedDir = PROTECTED_DEEP_DIRS.find(dir => normalizedId.includes(dir));
  if (matchedDir && DEEP_TD_RE.test(code)) {
    throw new Error(`[ui-audit] 禁止在 ${matchedDir} 下覆写 TDesign 私有样式 :deep(.t-*) (${id})`);
  }
}

export function setupUiAuditPlugin(): Plugin {
  return {
    name: 'nds-v3-ui-audit',
    enforce: 'pre',
    transform(code, id) {
      checkUiAuditSource(code, id);
      return null;
    }
  };
}
