import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { openUpstreamWidget } from './theme-upstream-widget.mjs';

const layouts = ['side', 'top', 'mix', 'dual-column', 'mix-vertical', 'mix-horizontal'];
const presets = ['tdesign-default', 'tencent-cloud'];
const hostSelectors = {
  title: '.dock-preset-title',
  card: '.dock-preset-card',
  swatch: '.preset-swatch',
  logo: '.preset-logo',
  label: '.preset-label',
  indicator: '.preset-selected',
  operations: '.dock-operations'
};
const upstreamSelectors = {
  title: '.recommend-theme__title',
  card: '.recommend-theme__flex > div',
  swatch: '.recommend-theme__flex-theme',
  logo: '.recommend-theme__flex-theme > div:first-child svg',
  label: '.recommend-theme__flex > div > p',
  indicator: '.recommend-theme__flex-theme--active svg',
  operations: '.dock__operation'
};

async function measure(dock, selectors) {
  return dock.evaluate(async (root, sel) => {
    await Promise.all([...root.querySelectorAll('img')].map(img => img.decode()));
    await Promise.allSettled(root.getAnimations({ subtree: true }).map(animation => animation.finished));
    const box = root.getBoundingClientRect();
    const read = el => {
      const r = el.getBoundingClientRect();
      const c = getComputedStyle(el);
      return {
        x: r.x - box.x,
        y: r.y - box.y,
        width: r.width,
        height: r.height,
        font: c.fontSize,
        line: c.lineHeight,
        weight: c.fontWeight,
        background: c.backgroundColor,
        color: c.color,
        radius: c.borderRadius,
        text: el.textContent.trim(),
        visible: c.visibility,
        opacity: c.opacity
      };
    };
    return {
      dock: read(root),
      bounds: {
        x: box.x,
        y: box.y,
        right: box.right,
        bottom: box.bottom,
        viewportWidth: innerWidth,
        viewportHeight: innerHeight
      },
      ...Object.fromEntries(
        Object.entries(sel).map(([key, selector]) => [key, [...root.querySelectorAll(selector)].map(read)])
      )
    };
  }, selectors);
}

function compare(actual, expected, label) {
  for (const key of ['title', 'card', 'swatch', 'logo', 'label', 'indicator', 'operations']) {
    assert.equal(actual[key].length, expected[key].length, label + ' ' + key + ' count');
    actual[key].forEach((item, i) => {
      const upstream = expected[key][i];
      // NDS adds a grip and keeps settings/export/restore outside the
      // recommendation region. Width of the row/title may differ; cards,
      // position relative to dock, and all other vertical geometry must agree.
      for (const prop of ['x', 'y', 'width', 'height']) {
        if (prop === 'width' && ['title', 'operations'].includes(key)) continue;
        assert.ok(
          Math.abs(item[prop] - upstream[prop]) < 1,
          label + ' ' + key + ' ' + prop + ': ' + JSON.stringify({ actual: item, upstream })
        );
      }
      if (['title', 'label'].includes(key))
        for (const prop of ['font', 'line', 'weight', 'text', 'color'])
          assert.equal(item[prop], upstream[prop], label + ' ' + key + ' ' + prop);
      if (['card', 'swatch'].includes(key))
        for (const prop of ['radius', 'background'])
          assert.equal(item[prop], upstream[prop], label + ' ' + key + ' ' + prop);
      assert.equal(item.visible, 'visible');
      assert.equal(item.opacity, '1');
    });
  }
  assert.equal(actual.dock.height, expected.dock.height, label + ' integrated dock height');
  assert.equal(actual.dock.radius, expected.dock.radius, label + ' dock radius');
  assert.equal(actual.dock.background, expected.dock.background, label + ' dock background');
  const r = actual.bounds;
  assert.ok(
    r.x >= 0 && r.y >= 0 && r.right <= r.viewportWidth && r.bottom <= r.viewportHeight,
    label + ' viewport bounds'
  );
}

export async function verifyThemePresetDock(browser, url) {
  const reference = await openUpstreamWidget(browser, { openEditor: false, showSetting: true });
  const official = reference.page;
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, locale: 'zh-CN' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const out = 'test-results';
  const expected = {};
  const records = [];
  const trigger = page.getByTestId('studio-preset-open');
  const dock = page.locator('.theme-dock');
  const panel = page.locator('.dock-preset-panel');
  const close = async () => {
    await trigger.click();
    await panel.waitFor({ state: 'detached' });
  };
  const set = async (presetId, mode, layout, overrides = {}) => {
    await page.evaluate(
      ({ presetId, mode, layout, overrides }) => {
        const store = window.__NDS_LAYOUT_STORE__;
        store.adminTheme.cancel();
        store.adminTheme.change({
          presetId,
          brandInput: presetId === 'tdesign-default' ? '#0052D9' : '#006EFF',
          overrides
        });
        store.applyStyleConfig(
          { layout, mode, showHeader: true, splitMenu: true },
          { immediate: true, persist: false }
        );
      },
      { presetId, mode, layout, overrides }
    );
    await page.waitForFunction(
      ({ presetId, layout, mode }) => {
        const root = document.querySelector('[data-shell="admin"]');
        return (
          root?.dataset.adminPreset === presetId &&
          root?.dataset.layoutMode === layout &&
          document.querySelector('.theme-dock')?.dataset.mode === mode
        );
      },
      { presetId, mode, layout }
    );
  };
  const sample = async (preset, mode, label) => {
    await trigger.click();
    await panel.waitFor();
    await page.mouse.move(0, 0);
    assert.equal(await trigger.getAttribute('aria-expanded'), 'true');
    assert.equal(await page.getByTestId('studio-preset-' + preset).getAttribute('aria-pressed'), 'true');
    assert.equal(await panel.locator('[aria-pressed="true"]').count(), 1);
    const result = await measure(dock, hostSelectors);
    compare(result, expected[preset + '/' + mode], label);
    records.push({ label, result });
    if (label === 'side/' + preset + '/' + mode)
      await dock.screenshot({ path: out + '/preset-dock-' + preset + '-' + mode + '.png' });
    await close();
  };
  try {
    await mkdir(out, { recursive: true });
    await official.locator('.dock .generator-btn').first().click();
    await official.locator('.recommend-theme__title').waitFor();
    for (const [i, preset] of presets.entries()) {
      if (i) {
        await official.locator('.recommend-theme__flex > div').nth(i).click();
        if (!(await official.locator('.recommend-theme__title').isVisible()))
          await official.locator('.dock .generator-btn').first().click();
      }
      for (const mode of ['light', 'dark']) {
        await official.evaluate(mode => document.documentElement.setAttribute('theme-mode', mode), mode);
        await official.mouse.move(0, 0);
        await official.waitForFunction(mode => {
          const root = document.querySelector('td-theme-generator').shadowRoot;
          const card = root.querySelector('.recommend-theme__flex > div');
          return (
            card &&
            getComputedStyle(card).backgroundColor === (mode === 'dark' ? 'rgb(56, 56, 56)' : 'rgb(255, 255, 255)')
          );
        }, mode);
        expected[preset + '/' + mode] = await measure(official.locator('.dock'), upstreamSelectors);
        await official.locator('.dock').screenshot({ path: out + '/preset-upstream-' + preset + '-' + mode + '.png' });
      }
    }
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.getByTestId('dashboard-base-page').waitFor();
    for (const layout of layouts)
      for (const preset of presets)
        for (const mode of ['light', 'dark']) {
          await set(preset, mode, layout);
          await sample(preset, mode, layout + '/' + preset + '/' + mode);
        }
    await page.setViewportSize({ width: 1024, height: 768 });
    for (const preset of presets)
      for (const mode of ['light', 'dark']) {
        await set(preset, mode, 'dual-column', {
          '--td-font-size-body-small': '1px',
          '--td-font-size-body-medium': '1px',
          '--td-font-size-body-large': '1px',
          '--td-size-10': '4px',
          '--td-radius-medium': '0px'
        });
        await sample(preset, mode, 'extreme/' + preset + '/' + mode);
      }
    // Actual interaction and drag: no uncommitted profile change on opening,
    // outside click or Escape; selection still opens the save/cancel editor.
    await page.evaluate(() => window.__NDS_LAYOUT_STORE__.adminTheme.cancel());
    await trigger.click();
    await page.getByTestId('studio-preset-tdesign-default').focus();
    await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'detached' });
    assert.equal(await trigger.evaluate(el => document.activeElement === el), true);
    await trigger.click();
    await page.mouse.click(400, 300);
    await panel.waitFor({ state: 'detached' });
    const grip = await page.getByRole('button', { name: '拖动工具条' }).boundingBox();
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await page.mouse.down();
    await page.mouse.move(20, 30, { steps: 10 });
    await page.mouse.up();
    await trigger.click();
    await page.mouse.move(0, 0);
    const moved = await measure(dock, hostSelectors);
    assert.ok(moved.bounds.x >= 0 && moved.bounds.y >= 0 && moved.bounds.bottom <= moved.bounds.viewportHeight);
    await page.getByTestId('studio-preset-tencent-cloud').click();
    await panel.waitFor({ state: 'detached' });
    await page.getByTestId('theme-studio').waitFor();
    assert.equal(await page.evaluate(() => window.__NDS_LAYOUT_STORE__.adminTheme.effective.presetId), 'tencent-cloud');
    await page.getByTestId('studio-cancel').click();
    await page.getByTestId('theme-studio').waitFor({ state: 'detached' });
    assert.equal(
      await page.evaluate(() => window.__NDS_LAYOUT_STORE__.adminTheme.effective.presetId),
      'tdesign-default'
    );
    await trigger.click();
    await page.getByTestId('studio-preset-tencent-cloud').click();
    await page.getByTestId('studio-save').click();
    await page.getByTestId('theme-studio').waitFor({ state: 'detached' });
    await page.reload({ waitUntil: 'networkidle' });
    await trigger.click();
    assert.equal(await page.getByTestId('studio-preset-tencent-cloud').getAttribute('aria-pressed'), 'true');
    await close();
    assert.deepEqual([...errors, ...reference.errors], []);
    console.log(
      'Official integrated preset dock parity passed:',
      records.length,
      'cases plus keyboard, drag, save/cancel/reload'
    );
  } finally {
    await writeFile(
      out + '/preset-dock-parity.json',
      JSON.stringify({ expected, records, errors, upstreamErrors: reference.errors }, null, 2)
    );
    await page.close();
    await reference.context.close();
  }
}
