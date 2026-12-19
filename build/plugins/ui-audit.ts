import type { Plugin } from 'vite';

const FORBIDDEN_IMPORTS = ['naive-ui', 'ant-design-vue', '@elegant-router/vue'];
const DEEP_TD_RE = /:deep\(\s*\.t-/u;

export function setupUiAuditPlugin(): Plugin {
  return {
    name: 'nds-v3-ui-audit',
    enforce: 'pre',
    transform(code, id) {
      if (id.includes('node_modules')) return null;
      for (const pkg of FORBIDDEN_IMPORTS) {
        if (code.includes(`'${pkg}'`) || code.includes(`"${pkg}"`)) {
          throw new Error(`[ui-audit] 3.0 禁止引入已移除依赖 "${pkg}" (${id})`);
        }
      }
      if (id.includes('/src/layouts/') && DEEP_TD_RE.test(code)) {
        throw new Error(`[ui-audit] 禁止在 src/layouts/ 下覆写 TDesign 私有样式 :deep(.t-*) (${id})`);
      }
      return null;
    }
  };
}
