import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { openUpstreamWidget, selectUpstreamPreset, settle, read, setOfficialSize } from './theme-upstream-widget.mjs';

export async function verifyDefaultSize(browser, page, { preset, tab }) {
  const official = await openUpstreamWidget(browser);
  const ref = official.page;
  const baseline = JSON.parse(await readFile('packages/theme-core/src/admin-preset-tokens.json', 'utf8'))['tdesign-default'];
  try {
    await preset('tdesign-default');
    await tab('size');
    await ref.locator('.switch-tabs').getByText('尺寸', { exact: true }).click();
    await ref.getByText('组件大小', { exact: true }).click();
    await ref.getByText('comp-size-m', { exact: true }).click();
    await setOfficialSize(ref, 36, '--td-size-10');
    const input = page.getByTestId('studio-size-10').locator('input');
    await input.fill('36');
    await input.press('Enter');
    await input.blur();
    const proof = [];
    for (const mode of ['light', 'dark']) {
      await page.evaluate(mode => window.__NDS_LAYOUT_STORE__.setThemeMode(mode), mode);
      await ref.evaluate(mode => document.documentElement.setAttribute('theme-mode', mode), mode);
      await Promise.all([settle(ref), settle(page)]);
      const keys = Object.keys(baseline[mode]);
      assert.deepEqual(await read(page, keys), await read(ref, keys), 'default size via size-10 ' + mode);
      assert.equal((await read(page, ['--td-comp-size-m']))['--td-comp-size-m'], '36px');
      proof.push({ mode, tokens: keys.length });
    }
    await page.evaluate(() => window.__NDS_LAYOUT_STORE__.setThemeMode('light'));
    assert.deepEqual(official.errors, []);
    return proof;
  } finally {
    await official.context.close();
  }
}

/** Verify the upstream TCloud static panel mismatch without duplicating the bug. */
export async function verifyTencentSize(browser, page, { preset, tab }) {
  const official = await openUpstreamWidget(browser);
  const ref = official.page;
  const differences = [
    ['comp-paddingLR-xs', 'size-3'],
    ['comp-paddingTB-xs', 'size-3'],
    ['comp-paddingLR-l', 'size-7'],
    ['comp-paddingTB-l', 'size-7'],
    ['comp-paddingLR-xxl', 'size-8'],
    ['comp-paddingTB-xxl', 'size-8'],
    ['pop-padding-s', 'pop-padding-s'],
    ['pop-padding-m', 'pop-padding-m'],
    ['pop-padding-l', 'pop-padding-l']
  ];
  try {
    await selectUpstreamPreset(ref, 'tencent-cloud');
    await preset('tencent-cloud');
    await tab('size');
    for (const title of ['组件上下边距', '组件左右边距', '弹出层边距']) {
      await page.locator('.studio-content summary').filter({ hasText: title }).click();
    }
    const keys = differences.map(([name]) => '--td-' + name);
    const proof = [];
    for (const mode of ['light', 'dark']) {
      await page.evaluate(mode => window.__NDS_LAYOUT_STORE__.setThemeMode(mode), mode);
      await ref.evaluate(mode => document.documentElement.setAttribute('theme-mode', mode), mode);
      await settle(page);
      const computed = await read(page, keys),
        reference = await read(ref, keys);
      assert.deepEqual(computed, reference, 'Tencent actual CSS semantics ' + mode);
      for (const [name, target] of differences) {
        const label = page.getByRole('button', { name: '调节 ' + name, exact: true });
        assert.equal(await label.locator('small').innerText(), target, name + ' displays actual edit target');
      }
      proof.push({ mode, computed });
    }
    await page.evaluate(() => window.__NDS_LAYOUT_STORE__.setThemeMode('light'));
    await ref.evaluate(() => document.documentElement.setAttribute('theme-mode', 'light'));
    await ref.locator('.switch-tabs').getByText('尺寸', { exact: true }).click();
    await ref.getByText('组件左右边距', { exact: true }).click();
    await ref.getByText('comp-paddingLR-xs', { exact: true }).click();
    await setOfficialSize(ref, 17, '--td-size-2');
    const input = page
      .locator('.studio-content .token-row')
      .filter({
        has: page.getByRole('button', { name: '调节 comp-paddingLR-xs', exact: true })
      })
      .locator('input');
    await input.fill('17');
    await input.press('Enter');
    await input.blur();
    await Promise.all([settle(ref), settle(page)]);
    const changed = [
      '--td-size-2',
      '--td-size-3',
      '--td-comp-paddingLR-xs',
      '--td-comp-paddingTB-xs',
      '--td-comp-margin-xs'
    ];
    const actual = await read(page, changed),
      upstream = await read(ref, changed);
    assert.deepEqual(Object.values(actual), ['3px', '17px', '17px', '17px', '3px']);
    assert.deepEqual(Object.values(upstream), ['17px', '5px', '5px', '5px', '17px']);
    assert.deepEqual(official.errors, []);
    return { proof, actual, upstream };
  } finally {
    await official.context.close();
  }
}
