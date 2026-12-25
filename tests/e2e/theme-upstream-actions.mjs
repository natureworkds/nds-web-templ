import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { openUpstreamWidget, settle, read, setOfficialSize } from './theme-upstream-widget.mjs';

const require = createRequire(import.meta.url);
const defaultTokens = JSON.parse(await readFile('src/theme/admin-preset-tokens.json', 'utf8'))['tdesign-default'];
export async function verifyLiveUpstream(browser, page, { preset, tab, select }) {
  const official = await openUpstreamWidget(browser);
  const ref = official.page;
  const checks = [];
  const independentNeutral = {},
    frozenHeight = {};
  let heightEditedThenSize = false;
  const neutralKeys = mode =>
    Object.entries(defaultTokens[mode])
      .filter(([key, raw]) => key.startsWith('--td-gray-color-') || /var\(--td-gray-color-\d+\)/.test(raw))
      .map(([key]) => key);
  async function compare(label) {
    for (const mode of ['light', 'dark']) {
      await page.evaluate(mode => window.__NDS_LAYOUT_STORE__.setThemeMode(mode), mode);
      await ref.evaluate(mode => document.documentElement.setAttribute('theme-mode', mode), mode);
      await Promise.all([settle(page), settle(ref)]);
      const keys = Object.keys(defaultTokens[mode]);
      const actual = await read(page, keys),
        expected = await read(ref, keys);
      if (label === 'fresh profile') independentNeutral[mode] = actual;
      const except = label === 'fresh profile' ? [] : neutralKeys(mode);
      const differences = keys.filter(key => actual[key] !== expected[key]);
      if (label === 'explicit multiplier') frozenHeight[mode] = actual;
      // In 1.3.0 mode rehydration may reapply the saved height formula after
      // a later size-only edit, although the live size action did not do so.
      // NDS must keep the last explicit height across mode/save/reload.
      if (heightEditedThenSize) {
        for (const key of keys.filter(key => key.startsWith('--td-line-height-'))) {
          const previous = frozenHeight[mode][key];
          const next = parseFloat(actual[key.replace('line-height', 'font-size')]) * 1.5 + 'px';
          assert.equal(actual[key], previous, 'explicit height snapshot changed: ' + key);
          assert.ok(expected[key] === previous || expected[key] === next, 'new upstream height behavior: ' + key);
          if (actual[key] !== expected[key]) except.push(key);
          const shorthand = key.replace('line-height', 'font');
          if (actual[shorthand] !== expected[shorthand]) {
            assert.equal(
              actual[shorthand].replace(' / ' + previous + ' ', ' / ' + expected[key] + ' '),
              expected[shorthand]
            );
            except.push(shorthand);
          }
        }
      }
      // Official 1.3.0 regenerates independent gray on some brand actions.
      // NDS deliberately preserves an unlinked palette, not the upstream side-effect.
      // Permit only gray/its semantic aliases and require the NDS values stay unchanged.
      for (const key of neutralKeys(mode))
        assert.equal(actual[key], independentNeutral[mode][key], 'independent neutral must not change');
      assert.deepEqual(
        differences
          .filter(key => !except.includes(key))
          .map(key => ({ key, actual: actual[key], expected: expected[key] })),
        [],
        label + ' / ' + mode
      );
      checks.push({
        label,
        mode,
        tokens: keys.length,
        exceptions: differences.map(key => ({ key, actual: actual[key], expected: expected[key] }))
      });
    }
    await page.evaluate(() => window.__NDS_LAYOUT_STORE__.setThemeMode('light'));
    await ref.evaluate(() => document.documentElement.setAttribute('theme-mode', 'light'));
    await Promise.all([settle(page), settle(ref)]);
    console.log('Live official parity passed:', label);
  }
  async function refFontPreset(label) {
    await ref.locator('.segment-panel__select').filter({ visible: true }).first().click();
    await ref
      .locator('.t-select-option')
      .filter({ hasText: new RegExp('^' + label + '$') })
      .filter({ visible: true })
      .click();
  }
  try {
    await preset('tdesign-default');
    await tab('color');
    await compare('fresh profile');
    await ref.locator('.color-content__main .color-content__block').nth(1).click();
    await page.getByRole('button', { name: '风信子蓝', exact: true }).click();
    await compare('retain input #0894FA');
    await ref.locator('.switch-tabs').getByText('字体', { exact: true }).click();
    await tab('font');
    await refFontPreset('大号');
    await select('studio-font-preset', '大号');
    await compare('font size only');
    await ref.getByText('字体行高', { exact: true }).click();
    await ref.getByText('递增模式', { exact: true }).click();
    await page.getByText('递增倍数', { exact: true }).click();
    await compare('explicit multiplier');
    await refFontPreset('小号');
    await select('studio-font-preset', '小号');
    heightEditedThenSize = true;
    await compare('font after explicit height');

    await ref.locator('.switch-tabs').getByText('圆角', { exact: true }).click();
    await tab('radius');
    await refFontPreset('超大');
    await select('studio-radius-preset', '超大');
    await compare('radius preset');
    await ref.locator('.switch-tabs').getByText('阴影', { exact: true }).click();
    await tab('shadow');
    await refFontPreset('超深');
    await select('studio-shadow-preset', '超深');
    await compare('shadow preset');
    await ref.mouse.move(100, 100);
    await ref.mouse.click(100, 100);
    await ref.waitForTimeout(350);
    if (!(await ref.locator('.switch-tabs').isVisible())) await ref.locator('.dock .generator-btn').nth(1).click();
    await ref.locator('.switch-tabs').getByText('尺寸', { exact: true }).click();
    await tab('size');
    await ref.getByText('组件大小', { exact: true }).click();
    await ref.getByText('comp-size-m', { exact: true }).click();
    await setOfficialSize(ref, 36, '--td-size-10');
    const ndsNumber = page.getByTestId('studio-size-10').locator('input');
    await ndsNumber.fill('36');
    await ndsNumber.press('Enter');
    await ndsNumber.blur();
    await compare('component size via size-10');
    assert.equal((await read(page, ['--td-comp-size-m']))['--td-comp-size-m'], '36px');

    await ref.locator('.switch-tabs').getByText('字体', { exact: true }).click();
    await tab('font');
    if (!(await ref.getByText('固定模式', { exact: true }).isVisible()))
      await ref.getByText('字体行高', { exact: true }).click();
    await ref.getByText('固定模式', { exact: true }).click();
    await page.getByText('固定行高', { exact: true }).click();
    heightEditedThenSize = false;
    await compare('reapply fixed height');
    // Apply exactly the same current component library CSS on the reference side,
    // before its official theme styles. Compare final computed button geometry/style
    // to the same class contract inside the NDS admin scope.
    await ref.evaluate(
      css => {
        const style = document.createElement('style');
        style.textContent = css;
        document.head.prepend(style);
      },
      await readFile(require.resolve('tdesign-vue-next/dist/tdesign.min.css'), 'utf8')
    );
    const probe = (target, scope) =>
      target.evaluate(scope => {
        const el = document.createElement('button');
        el.className = 't-button t-button--variant-base t-button--theme-primary t-size-m';
        el.textContent = 'Token probe';
        (scope ? document.querySelector(scope) : document.body).append(el);
        const css = getComputedStyle(el);
        const result = Object.fromEntries(
          ['backgroundColor', 'color', 'borderRadius', 'fontSize', 'height', 'paddingLeft', 'paddingRight'].map(key => [
            key,
            css[key]
          ])
        );
        el.remove();
        return result;
      }, scope);
    const expected = await probe(ref, null);
    assert.deepEqual(await probe(page, '[data-shell="admin"]'), expected, 'component computed style');
    assert.deepEqual(official.errors, []);
    // Download both actual CSS outputs; round-trip computed values in clean documents.
    const refDownload = ref.waitForEvent('download');
    await ref.locator('.dock .export-btn button').click();
    const officialCss = await readFile(await (await refDownload).path(), 'utf8');
    const ndsDownload = page.waitForEvent('download');
    await page.getByTestId('studio-export-official-css').click();
    const ndsCss = await readFile(await (await ndsDownload).path(), 'utf8');
    const roundTrip = [];
    for (const [name, css, original] of [
      ['official', officialCss, ref],
      ['nds', ndsCss, page]
    ]) {
      const exported = await browser.newPage();
      try {
        await exported.addStyleTag({ content: css });
        for (const mode of ['light', 'dark']) {
          const keys = Object.keys(defaultTokens[mode]);
          await exported.evaluate(mode => document.documentElement.setAttribute('theme-mode', mode), mode);
          if (name === 'official')
            await original.evaluate(mode => document.documentElement.setAttribute('theme-mode', mode), mode);
          else await original.evaluate(mode => window.__NDS_LAYOUT_STORE__.setThemeMode(mode), mode);
          await settle(original);
          assert.deepEqual(await read(exported, keys), await read(original, keys), name + ' CSS export ' + mode);
          roundTrip.push({ name, mode, tokens: keys.length });
        }
      } finally {
        await exported.close();
      }
    }
    await page.evaluate(() => window.__NDS_LAYOUT_STORE__.setThemeMode('light'));
    return { checks, component: expected, roundTrip };
  } finally {
    await official.context.close();
  }
}
