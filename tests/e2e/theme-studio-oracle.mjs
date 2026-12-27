import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const names = [
  'brand-color',
  'bg-color-page',
  'success-color',
  'warning-color',
  'error-color',
  'gray-color-1',
  'font-family',
  'font-size-body-medium',
  'radius-medium',
  'shadow-1',
  'comp-size-m',
  'size-10',
  'text-color-primary'
];
export async function sampleTheme(page, shell = 'admin') {
  await page.waitForTimeout(140);
  return page.evaluate(
    ({ names, shell }) => {
      const node = document.querySelector('[data-shell="' + shell + '"]');
      const s = getComputedStyle(node);
      const card = document.querySelector('[data-testid="kpi-card-revenue"]');
      const cardStyle = card ? getComputedStyle(card) : null;
      return {
        card: cardStyle ? { background: cardStyle.backgroundColor, radius: cardStyle.borderRadius } : null,
        values: Object.fromEntries(names.map(n => [n, s.getPropertyValue('--td-' + n).trim()])),
        rootMode: document.documentElement.getAttribute('theme-mode'),
        styles: document.querySelectorAll('#nds-theme-stylesheet').length,
        externalStyles: document.querySelectorAll('#custom-theme,#custom-theme-dark,#custom-theme-extra').length
      };
    },
    { names, shell }
  );
}

export async function verifyOracle(browser, page, preset, baselineTokens) {
  // Independent official CSS download applied in separate document: compare every defined root token.
  const baseline = baselineTokens;
  const parity = [];
  const reference = await browser.newPage();
  try {
    for (const [presetId, file] of [
      ['tdesign-default', 'default.css'],
      ['tencent-cloud', 'tencent-cloud.css']
    ]) {
      await preset(presetId);
      await reference.goto('about:blank');
      await reference.addStyleTag({ content: await readFile('packages/theme-core/oracle/' + file, 'utf8') });
      for (const mode of ['light', 'dark']) {
        await page.evaluate(m => window.__NDS_LAYOUT_STORE__.setThemeMode(m), mode);
        await reference.evaluate(m => document.documentElement.setAttribute('theme-mode', m), mode);
        await page.waitForTimeout(100);
        const keys = Object.keys(baseline[presetId][mode]);
        const read = keys =>
          Object.fromEntries(
            keys.map(key => [
              key,
              getComputedStyle(document.documentElement).getPropertyValue(key).trim().toLowerCase().replace(/\s+/g, ' ')
            ])
          );
        const actual = await page.evaluate(read, keys);
        const expected = await reference.evaluate(read, keys);
        const diff = keys
          .filter(k => actual[k] !== expected[k])
          .map(k => ({ key: k, actual: actual[k], expected: expected[k] }));
        parity.push({ preset: presetId, mode, count: keys.length, diff });
        assert.deepEqual(diff, [], presetId + ' ' + mode + ' computed root parity');
      }
    }
  } finally {
    await reference.close();
  }
  await page.evaluate(() => window.__NDS_LAYOUT_STORE__.setThemeMode('light'));
  return parity;
}

export async function verifyExtraRules(page, official, scoped) {
  const raw = await readFile('packages/theme-core/oracle/tencent-cloud.css', 'utf8');
  const compared = await page.evaluate(
    ({ raw, official, scoped }) => {
      const read = css => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(css);
        return [...sheet.cssRules];
      };
      const record = rule => ({
        selector: rule.selectorText,
        decls: Array.from(rule.style).map(k => [k, rule.style.getPropertyValue(k), rule.style.getPropertyPriority(k)])
      });
      const components = rules =>
        rules.filter(r => r instanceof CSSStyleRule && !r.selectorText.startsWith(':root')).map(record);
      const keyframes = rules =>
        rules
          .filter(r => r instanceof CSSKeyframesRule)
          .map(r => ({ name: r.name, frames: [...r.cssRules].map(f => ({ key: f.keyText, decls: f.style.cssText })) }));
      const expected = read(raw),
        actual = read(official),
        runtime = read(scoped);
      return {
        expected: components(expected),
        actual: components(actual),
        expectedFrames: keyframes(expected),
        actualFrames: keyframes(actual),
        scopedCount: runtime.filter(r => r instanceof CSSStyleRule).length,
        scopedSelectors: runtime.filter(r => r instanceof CSSStyleRule).map(r => r.selectorText),
        scopedFrames: keyframes(runtime)
      };
    },
    { raw, official, scoped }
  );
  assert.deepEqual(compared.actual, compared.expected);
  assert.deepEqual(compared.actualFrames, compared.expectedFrames);
  assert.ok(compared.scopedSelectors.every(selector => selector.startsWith(':root[data-active-shell="admin"]')));
  assert.equal(compared.scopedFrames[0].name, 'nds-admin-tcloud-tree-toggle');
  return {
    officialRules: compared.actual.length,
    officialKeyframes: compared.actualFrames[0].frames.length,
    scopedRules: compared.scopedCount
  };
}
