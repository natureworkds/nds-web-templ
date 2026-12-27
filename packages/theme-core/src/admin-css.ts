import type { AdminThemeProfile } from './admin-profile.js';
import type { TokenMap } from './admin-compiler.js';
import extras from './official/preset-extras.json';

type Rule = (typeof extras)['tencent-cloud']['rules'][number];
const ADMIN_ROOT = ":root[data-active-shell='admin']";

export function declarations(tokens: TokenMap) {
  return Object.entries(tokens)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join('\n');
}
function ruleText(rule: Rule, selector = rule.selector) {
  return `${selector} {\n${rule.declarations.map(d => `  ${d.property}: ${d.value}${d.important ? ' !important' : ''};`).join('\n')}\n}`;
}
// Split only top-level commas, not :not(...) selector lists or attribute values.
export function splitSelectors(selector: string) {
  let depth = 0;
  let quote = '';
  let start = 0;
  const result: string[] = [];
  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i]!;
    if (quote) {
      if (ch === quote && selector[i - 1] !== '\\') quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    else if (ch === ',' && !depth) {
      result.push(selector.slice(start, i).trim());
      start = i + 1;
    }
  }
  return [...result, selector.slice(start).trim()];
}

export function extraRules(profile: AdminThemeProfile, scoped: boolean) {
  if (profile.presetId !== 'tencent-cloud') return '';
  const rules = extras['tencent-cloud'].rules;
  const result: string[] = [];
  for (const rule of rules) {
    if (rule.disposition === 'keyframe') continue;
    if (scoped && rule.disposition === 'example-only') continue;
    const selector = scoped
      ? splitSelectors(rule.selector)
          .map(s => {
            // Scoping boosts the generic active rules above TDesign's opened sidebar rule.
            // Keep the parent active for routing, but let the visible child carry the fill.
            if (s === '.t-menu__item.t-is-active' || s === '.t-menu--dark .t-menu__item.t-is-active') {
              s += ':not(:where(.t-default-menu:not(.t-is-collapsed) .t-menu__item.t-is-opened))';
            }
            // Keep the base sidebar rule at two classes of specificity. TDesign's
            // deeper .t-menu__sub rules must win, including for custom token values.
            if (s === '.t-default-menu .t-menu__item') {
              return ADMIN_ROOT + ' :where(' + s + '):not(:where(.theme-studio, .theme-studio *))';
            }
            // Avoid changing the editor itself; preserve pseudo-element grammar.
            const pseudo = s.indexOf('::');
            const exclusion = ':not(:where(.theme-studio, .theme-studio *):not(.studio-footer, .studio-footer *))';
            return ADMIN_ROOT + ' ' + (pseudo < 0 ? s + exclusion : s.slice(0, pseudo) + exclusion + s.slice(pseudo));
          })
          .join(',\n')
      : rule.selector;
    result.push(ruleText(rule, selector));
  }
  const frames = rules
    .filter(r => r.disposition === 'keyframe')
    .map(r => ruleText(r))
    .join('\n');
  // Never redefine TDesign's global animation in the NDS runtime.
  const animation = scoped ? 'nds-admin-tcloud-tree-toggle' : 't-tree-toggle';
  result.push(`@keyframes ${animation} {\n${frames}\n}`);
  if (scoped)
    result.push(
      `${ADMIN_ROOT} .t-tree--transition .t-tree__item--enter-active:not(:where(.theme-studio *)),\n${ADMIN_ROOT} .t-tree--transition .t-tree__item--leave-active:not(:where(.theme-studio *)) { animation-name: ${animation}; }`
    );
  return result.join('\n');
}

export function officialCss(profile: AdminThemeProfile, light: TokenMap, dark: TokenMap) {
  const commonKeys = new Set(extras[profile.presetId].commonKeys);
  const common: TokenMap = {};
  const lightOnly: TokenMap = {};
  const darkOnly: TokenMap = {};
  for (const [key, v] of Object.entries(light)) {
    if (commonKeys.has(key) && dark[key] === v) common[key] = v;
    else lightOnly[key] = v;
  }
  for (const [key, v] of Object.entries(dark)) if (!(key in common)) darkOnly[key] = v;
  if (profile.presetId === 'tencent-cloud') common['--ripple-color'] = 'var(--td-gray-color-12)';
  return (
    [
      `:root, :root[theme-mode="light"] {\n${declarations(lightOnly)}\n}`,
      `:root.dark, :root[theme-mode="dark"] {\n${declarations(darkOnly)}\n}`,
      `:root {\n${declarations(common)}\n}`,
      extraRules(profile, false)
    ].join('\n\n') + '\n'
  );
}
