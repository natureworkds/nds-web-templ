import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const oracle = JSON.parse(await readFile(new URL('../../packages/theme-core/oracle/palettes.json', import.meta.url), 'utf8'));

const get = async (page, key) =>
  page.evaluate(key => getComputedStyle(document.documentElement).getPropertyValue(key).trim(), key);
const setInput = async (input, value) => {
  await input.fill(String(value));
  await input.press('Enter');
  await input.blur();
};
export const setColor = async (page, label, value) => {
  await page.getByRole('button', { name: label, exact: true }).click();
  const editor = page.locator('[data-testid="studio-color-popup"][data-color-label=' + JSON.stringify(label) + ']');
  await editor.waitFor({ state: 'visible' });
  const entry = editor.getByTestId('studio-color-value');
  await entry.fill(value);
  await entry.press('Tab');
  await editor.getByTestId('studio-color-close').click();
  await page.waitForFunction(label => {
    const el = [...document.querySelectorAll('[data-testid="studio-color-popup"]')].find(
      x => x.dataset.colorLabel === label
    );
    return !el || el.inert;
  }, label);
  await editor.waitFor({ state: 'hidden' });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
};
const colors = [
  ['腾讯蓝', '#0052D9'],
  ['风信子蓝', '#0894FA'],
  ['金花茶黄', '#F3B814'],
  ['珙桐绿', '#45C58B'],
  ['鸢尾绿', '#0ED6CA'],
  ['花丹蓝', '#53B1FD'],
  ['百子莲紫', '#7A5AF8'],
  ['玉兰粉', '#EF45B3'],
  ['豆衫红', '#F54343'],
  ['蔷薇红', '#FF5479'],
  ['万寿菊橙', '#FD853A'],
  ['微信绿', '#07C160'],
  ['腾云黑', '#262626'],
  ['文旅紫', '#623BFF'],
  ['政务红', '#EE1C25']
];

export async function verifyOfficialActions(page, { preset, tab, select }) {
  const checks = [];
  await preset('tdesign-default');
  await tab('color');
  await page.getByTestId('color-gray').locator('summary').click();
  assert.equal(await page.getByTestId('palette-gray').locator('[data-token]').count(), 12);
  await page.evaluate(() => window.__NDS_LAYOUT_STORE__.setThemeMode('dark'));
  assert.equal(await page.getByTestId('palette-gray').locator('[data-token]').count(), 12);
  await page.evaluate(() => window.__NDS_LAYOUT_STORE__.setThemeMode('light'));
  await page.waitForTimeout(120);

  const baseline = await get(page, '--td-gray-color-1');
  await setColor(page, '--td-bg-color-container-hover', '#abcdef');
  assert.equal(await get(page, '--td-bg-color-container-hover'), '#abcdef');
  assert.equal(await get(page, '--td-bg-color-secondarycontainer'), '#abcdef');
  await page.getByTestId('palette-gray').getByText('恢复色阶', { exact: true }).click();
  await page.waitForTimeout(120);
  assert.equal(await get(page, '--td-gray-color-1'), baseline);
  await page.getByTestId('studio-neutral').click();
  await page.waitForTimeout(120);
  const linked = oracle.neutral;
  assert.deepEqual(
    await page.evaluate(() =>
      Array.from({ length: 14 }, (_, i) =>
        getComputedStyle(document.documentElement)
          .getPropertyValue('--td-gray-color-' + (i + 1))
          .trim()
      )
    ),
    linked
  );
  await page.getByTestId('studio-neutral').click();
  await page.waitForTimeout(120);
  assert.equal(await get(page, '--td-gray-color-1'), baseline);
  await setColor(page, '中性色基色', '#A1B2C3');
  const grayValues = () =>
    page.evaluate(() =>
      Array.from({ length: 14 }, (_, i) =>
        getComputedStyle(document.documentElement)
          .getPropertyValue('--td-gray-color-' + (i + 1))
          .trim()
      )
    );
  assert.deepEqual(await grayValues(), oracle.independentGray);
  await page.getByTestId('studio-neutral').click();
  await page.waitForTimeout(120);
  await page.getByTestId('studio-neutral').click();
  await page.waitForTimeout(120);
  assert.deepEqual(await grayValues(), oracle.independentGray);
  await page.getByTestId('color-gray').getByText('重置', { exact: true }).click();
  await page.waitForTimeout(120);
  assert.equal(await get(page, '--td-gray-color-1'), baseline);
  checks.push('neutral 14 grades, 12 aliases, edit/recover/link/unlink');

  // New/reset profiles retain literal input by default; recommendation is opt-in.
  await page.getByRole('button', { name: '风信子蓝', exact: true }).click();
  await page.waitForTimeout(120);
  assert.equal(await get(page, '--td-brand-color'), '#0894fa');
  await page.getByText('智能推荐', { exact: true }).click();
  // Every recommendation is an actual user-facing action, not only a compiler test.
  for (let i = 0; i < colors.length; i++) {
    const [label, hex] = colors[i];
    if (i >= 3) await page.getByRole('button', { name: '官方推荐和场景推荐', exact: true }).hover();
    await page.getByRole('button', { name: label, exact: true }).click();
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => window.__NDS_LAYOUT_STORE__.adminTheme.effective.brandInput), hex);
    const expected = oracle.recommended[hex];
    assert.deepEqual(
      await page.evaluate(() =>
        Array.from({ length: 10 }, (_, i) =>
          getComputedStyle(document.documentElement)
            .getPropertyValue('--td-brand-color-' + (i + 1))
            .trim()
        )
      ),
      expected
    );
  }
  await page.getByTestId('studio-tab-color').click();
  await page.getByText('保留输入', { exact: true }).click();
  await page.waitForTimeout(120);
  assert.equal(await get(page, '--td-brand-color'), '#ee1c25');
  assert.ok(await page.getByText(/HSV: /).isVisible());
  assert.ok(await page.getByText(/RGB: /).isVisible());
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: '复制主题色', exact: true }).click();
  assert.equal((await page.evaluate(() => navigator.clipboard.readText())).toUpperCase(), '#EE1C25');

  const old = await get(page, '--td-brand-color-1');
  await setColor(page, '--td-brand-color-light', '#abcded');
  assert.equal(await get(page, '--td-brand-color-light'), '#abcded');
  await page.getByTestId('palette-brand').getByText('恢复色阶', { exact: true }).click();
  await page.waitForTimeout(120);
  assert.equal(await get(page, '--td-brand-color-1'), old);
  checks.push('15 presets, recommendation and retain strategy, single brand grade and recover');
  // Each functional palette exposes all ten grades and six semantics.
  for (const [type, label, hex] of [
    ['success', '成功色', '#33AA44'],
    ['error', '错误色', '#AA3344'],
    ['warning', '警告色', '#F89511']
  ]) {
    await page
      .getByTestId('color-' + type)
      .locator('summary')
      .click();
    const palette = page.getByTestId('palette-' + type);
    assert.equal(await palette.locator('.grades button').count(), 10);
    assert.equal(await palette.locator('[data-token]').count(), 6);
    await setColor(page, label + '基色', hex);
    const actual = await page.evaluate(
      type =>
        Array.from({ length: 10 }, (_, i) =>
          getComputedStyle(document.documentElement)
            .getPropertyValue('--td-' + type + '-color-' + (i + 1))
            .trim()
        ),
      type
    );
    assert.deepEqual(actual, oracle.functional[hex]);
    const alias = '--td-' + type + '-color-light';
    const before = await get(page, alias);
    const baseBefore = await page.evaluate(type => window.__NDS_LAYOUT_STORE__.adminTheme.effective[type], type);
    await setColor(page, alias, '#abcdef');
    assert.equal(await get(page, alias), '#abcdef');
    const changed = await page.evaluate(
      type =>
        Array.from({ length: 10 }, (_, i) =>
          getComputedStyle(document.documentElement)
            .getPropertyValue('--td-' + type + '-color-' + (i + 1))
            .trim()
        ),
      type
    );
    assert.equal(changed[0], '#abcdef');
    assert.deepEqual(changed.slice(1), actual.slice(1));
    assert.equal(await page.evaluate(type => window.__NDS_LAYOUT_STORE__.adminTheme.effective[type], type), baseBefore);
    await palette.getByText('恢复色阶', { exact: true }).click();
    await page.waitForTimeout(120);
    assert.equal(await get(page, alias), before);
  }
  checks.push('success/error/warning: all 10 grades, 6 semantic rows and base editor');

  await preset('tdesign-default');
  await tab('font');
  await select('studio-font-preset', '默认');
  const group = page
    .locator('.studio-content .token-row')
    .filter({ hasText: 'body-medium' })
    .filter({ has: page.locator('input') })
    .first();
  await setInput(group.locator('input'), 15);
  await page.waitForTimeout(120);
  assert.equal(await get(page, '--td-font-size-body-medium'), '15px');
  assert.equal(await get(page, '--td-font-size-link-medium'), '15px');
  assert.equal(await get(page, '--td-line-height-body-medium'), '22px');
  await page.getByText('Token模式', { exact: true }).click();
  assert.equal(await page.locator('.studio-content .font-sample').count(), 16);
  await setInput(
    page
      .locator('.studio-content .token-row')
      .filter({ hasText: 'body-medium' })
      .filter({ has: page.locator('input') })
      .first()
      .locator('input'),
    16
  );
  await page.waitForTimeout(120);
  assert.equal(await get(page, '--td-font-size-body-medium'), '16px');
  assert.equal(await get(page, '--td-font-size-link-medium'), '15px');
  await page.getByRole('button', { name: '+12', exact: true }).click();
  await page.waitForTimeout(120);
  assert.equal(await get(page, '--td-line-height-body-medium'), '28px');
  await page.getByText('递增倍数', { exact: true }).click();
  await page.waitForTimeout(120);
  assert.equal(await get(page, '--td-line-height-body-medium'), '24px');
  await select('studio-font-preset', '大号');
  await page.waitForTimeout(120);
  assert.equal(await get(page, '--td-font-size-body-medium'), '15px');
  assert.equal(await get(page, '--td-line-height-body-medium'), '24px');
  assert.equal(await page.locator('.studio-content [aria-label^="--td-text-color-"]').count(), 7);
  await setColor(page, '--td-text-color-primary', 'rgba(1, 2, 3, 0.5)');
  assert.equal(await get(page, '--td-text-color-primary'), 'rgba(1, 2, 3, 0.5)');
  checks.push('font grouped/token edits, plus/multiplier line height, seven text colors and alpha');

  await tab('shadow');
  await select('studio-shadow-preset', '默认');
  const first = page.locator('.shadow-card').first();
  await first.locator('summary').click();
  assert.equal(await first.locator('.shadow-layer').count(), 3);
  await first.getByText('添加阴影层', { exact: true }).click();
  assert.equal(await first.locator('.shadow-layer').count(), 4);
  await setInput(first.locator('.shadow-layer').last().locator('input').first(), 7);
  await page.waitForTimeout(120);
  assert.match(await get(page, '--td-shadow-1'), /7px 2px 4px 0px/);
  await first.getByRole('button', { name: 'shadow-1 阴影颜色', exact: true }).last().click();
  const shadowColor = page.getByTestId('studio-color-value').filter({ visible: true });
  await shadowColor.fill('rgba(50, 60, 70, 0.4)');
  await shadowColor.press('Tab');
  await page.getByTestId('studio-color-close').filter({ visible: true }).click();
  await page.waitForTimeout(120);
  assert.match(await get(page, '--td-shadow-1'), /rgba\(50, 60, 70, 0.4\)/);

  await first.locator('.shadow-layer').last().getByText('移除', { exact: true }).click();
  assert.equal(await first.locator('.shadow-layer').count(), 3);
  checks.push('shadow layers add, edit axis, remove');

  await tab('size');
  assert.equal(await page.locator('.studio-content .size-bar').count(), 16);
  for (const detail of await page.locator('.studio-content details').all()) await detail.locator('summary').click();
  assert.equal(await page.locator('.studio-content details .token-row').count(), 39);
  const m = page
    .locator('.studio-content details .token-row')
    .filter({ hasText: 'comp-size-m' })
    .first()
    .locator('input');
  await setInput(m, 35);
  await page.waitForTimeout(120);
  assert.equal(await get(page, '--td-comp-size-m'), '35px');
  assert.equal(await get(page, '--td-comp-margin-xxxl'), '35px');
  await page.getByRole('button', { name: '调节 comp-size-m', exact: true }).click();
  const slider = page.locator('.size-adjust-popup .t-slider__button-wrapper').filter({ visible: true });
  await slider.press('ArrowRight');
  await page.waitForTimeout(120);
  assert.equal(await get(page, '--td-comp-size-m'), '36px');
  assert.equal(await get(page, '--td-comp-margin-xxxl'), '36px');
  await page.getByTestId('studio-size-close').filter({ visible: true }).click();

  checks.push('16 size grades, 39 semantics, cross-group shared alias');
  const beforeReset = await page.evaluate(() => JSON.stringify(window.__NDS_LAYOUT_STORE__.adminTheme.effective));
  await page.getByRole('button', { name: '恢复默认主题', exact: true }).click();
  await page.locator('.t-popconfirm__cancel').filter({ visible: true }).click();
  await page.locator('.t-popconfirm__content').filter({ visible: true }).waitFor({ state: 'hidden' });
  assert.equal(
    await page.evaluate(() => JSON.stringify(window.__NDS_LAYOUT_STORE__.adminTheme.effective)),
    beforeReset
  );
  await page.getByRole('button', { name: '恢复默认主题', exact: true }).click();
  await page.locator('.t-popconfirm__confirm').filter({ visible: true }).click();
  await page.waitForTimeout(120);
  assert.equal(
    await page.evaluate(() => Object.keys(window.__NDS_LAYOUT_STORE__.adminTheme.effective.overrides).length),
    0
  );
  checks.push('dock reset confirmation: cancel preserves draft, confirm restores preset');
  return checks;
}
