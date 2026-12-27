import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { expandSideGroup } from '../admin-navigation.mjs';

// Measure the vendor layout/menu CSS and frozen official export in a document without NDS styles.
async function referenceSizes(reference, cloud) {
  await reference.goto('about:blank');
  let tree = '<div class="t-menu__item"></div>';
  for (let depth = 1; depth < 4; depth++) {
    tree = '<div class="t-menu__item"></div><div class="t-menu__sub">' + tree + '</div>';
  }
  await reference.setContent(`
    <style>* { transition: none !important; }</style>
    <header class="t-layout__header"><div class="t-head-menu">
      <div class="t-head-menu__inner"><div class="t-menu__item t-is-active"></div></div>
    </div></header>
    <div class="t-default-menu t-is-collapsed"></div>
    <div class="t-default-menu" id="tree">${tree}</div>
    <div class="t-default-menu" id="rail-reference"><div class="t-default-menu__inner">
      <div class="t-menu"><div class="t-menu__item"></div><div class="t-menu__item"></div></div>
    </div></div>`);
  await reference.addStyleTag({ path: 'node_modules/tdesign-vue-next/dist/tdesign.css' });
  await reference.addStyleTag({ path: 'packages/theme-core/oracle/' + (cloud ? 'tencent-cloud' : 'default') + '.css' });
  return reference.evaluate(() => ({
    header: document.querySelector('header').offsetHeight,
    active: document.querySelector('.t-menu__item').offsetHeight,
    collapsed: document.querySelector('.t-default-menu').offsetWidth,
    indent: [...document.querySelectorAll('#tree .t-menu__item')].map(el => getComputedStyle(el).paddingLeft),
    railRowHeight: document.querySelector('#rail-reference .t-menu__item').getBoundingClientRect().height,
    railGap: parseFloat(
      getComputedStyle(document.querySelector('#rail-reference .t-menu__item:nth-child(2)')).marginTop
    )
  }));
}

async function verifySidebarTree(page, indent) {
  const id = key => page.getByTestId(key);
  const title = key => id('submenu-' + key).locator(':scope > .t-menu__item');
  await expect(id('nav-item-demo-map.view')).toBeHidden();
  await expandSideGroup(page, 'plugins');
  await title('plugins').click();
  await expect(id('nav-item-demo-map.view')).toBeHidden();
  for (const key of ['workspace', 'workspace-multi', 'workspace-third']) await expandSideGroup(page, key);
  const leaf = id('nav-item-workspace-level-4');
  await leaf.click();
  await id('workspace-level-4-page').waitFor();
  const rows = [title('workspace'), title('workspace-multi'), title('workspace-third'), leaf];
  for (const [index, row] of rows.entries()) await expect(row).toHaveCSS('padding-left', indent[index]);
  await expect(id('nav-item-workspace-workbench')).toHaveCSS('padding-left', indent[1]);
  await expect(id('nav-item-workspace-level-3')).toHaveCSS('padding-left', indent[2]);
  await id('nav-item-dashboard-base').click();
  await id('dashboard-base-page').waitFor();
  await expect(leaf).toBeVisible();
  await expect(id('submenu-plugins')).not.toHaveClass(/t-is-opened/);
  await title('workspace').click();
  await expect(leaf).toBeHidden();
}

export async function verifyShellParity(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1358, height: 780 } });
  const reference = await browser.newPage();
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  const id = key => page.getByTestId(key);
  const header = page.locator('header');
  const sidebar = page.locator('.admin-sider-theme');
  const active = header.locator('.t-menu__item.t-is-active').first();
  const configure = options =>
    page.evaluate(settings => {
      const { __NDS_LAYOUT_STORE__: store } = window;
      store.applyStyleConfig(settings, { persist: false, immediate: true });
    }, options);
  const parent = sidebar.locator('.t-submenu > .t-menu__item.t-is-active').first();
  const checkTree = async (key, bg, cloud) => {
    const child = id('nav-item-' + key);
    await expect(child).toBeVisible();
    await expect(child).toHaveClass(/t-is-active/);
    await expect(parent).toHaveClass(/t-is-opened/);
    await expect(parent).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    if (cloud) await expect(child).toHaveCSS('background-color', bg);
  };
  const bounds = async node => {
    const { y, height } = await node.boundingBox();
    return [y, y + height];
  };
  try {
    await page.goto(url);
    await id('dashboard-base-page').waitFor();
    for (const cloud of [false, true]) {
      const sizes = await referenceSizes(reference, cloud);
      for (const mode of ['light', 'dark']) {
        const [bg, fg] = await reference.evaluate(themeMode => {
          document.documentElement.setAttribute('theme-mode', themeMode);
          const item = getComputedStyle(document.querySelector('.t-menu__item'));
          return [item.backgroundColor, item.color];
        }, mode);
        await page.evaluate(useCloud => {
          const { __NDS_LAYOUT_STORE__: store } = window;
          store.adminTheme.change({
            presetId: useCloud ? 'tencent-cloud' : 'tdesign-default',
            brandInput: useCloud ? '#006EFF' : '#0052D9',
            brandRegenerated: false,
            overrides: {}
          });
        }, cloud);
        for (const layout of ['top', 'side', 'dual-column', 'mix', 'mix-vertical', 'mix-horizontal']) {
          const full = ['top', 'mix', 'mix-horizontal'].includes(layout);
          await configure({
            layout,
            mode,
            splitMenu: true,
            isHeaderFixed: true,
            isSidebarFixed: true,
            isSidebarCompact: false
          });
          await expect(header).toHaveCSS('height', sizes.header + 'px');
          if (!['side', 'dual-column'].includes(layout)) {
            await expect(active).toHaveCSS('height', sizes.active + 'px');
            if (cloud) {
              assert.deepEqual(await bounds(active), await bounds(header), layout);
              await expect(active).toHaveCSS('background-color', bg);
              await expect(active).toHaveCSS('color', fg);
              if (layout === 'top' || layout === 'mix-horizontal') {
                await id('top-submenu-dashboard').hover();
                const leaf = id('top-nav-item-dashboard-base');
                await expect(leaf).toBeVisible();
                await expect(active).toHaveCSS('background-color', bg);
                await expect(leaf).toHaveCSS('background-color', bg);
                assert.ok((await leaf.boundingBox()).y >= sizes.header);
                await page.mouse.move(0, 500);
              }
            }
          }
          if (layout === 'top') continue;
          if (['dual-column', 'mix-horizontal'].includes(layout)) {
            const first = await id('rail-item-dashboard').boundingBox();
            const next = await id('rail-item-workspace').boundingBox();
            assert.equal(first.height, sizes.railRowHeight, layout + ' official rail row height');
            assert.equal(next.y - first.y - first.height, sizes.railGap, layout + ' official rail gap');
          }
          await expect.poll(() => bounds(sidebar)).toEqual([full ? sizes.header : 0, 780]);
          if (!full) await expect(sidebar.locator('.t-menu__logo')).toHaveCSS('height', sizes.header + 'px');
          if (cloud) {
            await expect(id('nav-item-dashboard-base')).toHaveCSS('background-color', bg);
            if (['dual-column', 'mix-horizontal'].includes(layout)) {
              await expect(id('rail-item-dashboard')).toHaveCSS('background-color', bg);
              await expect(id('rail-item-dashboard')).toHaveCSS('color', fg);
              await expect(id('rail-item-dashboard')).toHaveCSS('border-radius', '0px');
              assert.deepEqual(await bounds(id('rail-item-dashboard')), await bounds(id('nav-item-dashboard-base')));
            }
          }
          if (layout === 'side') {
            await checkTree('dashboard-base', bg, cloud);
            await verifySidebarTree(page, sizes.indent);
            if (cloud) {
              await parent.click();
              await expect(id('nav-item-dashboard-base')).toBeHidden();
              await expect(parent).toHaveCSS('background-color', bg);
              await parent.click();
              await checkTree('dashboard-base', bg, cloud);
              await expandSideGroup(page, 'workspace');
              await id('nav-item-workspace-workbench').click();
              await id('home-page').waitFor();
              await checkTree('workspace-workbench', bg, cloud);
              await id('nav-item-dashboard-base').click();
              await id('dashboard-base-page').waitFor();
              await checkTree('dashboard-base', bg, cloud);
            }
          }
          if (layout === 'mix' || layout === 'mix-vertical') {
            await configure({ splitMenu: false });
            await checkTree('dashboard-base', bg, cloud);
            await configure({ splitMenu: true });
            if (cloud) {
              await expect(active).toHaveCSS('background-color', bg);
              await expect(id('nav-item-dashboard-base')).toHaveCSS('background-color', bg);
            }
          }
          await configure({ isSidebarCompact: true });
          await expect(id('admin-sider')).toHaveCSS('width', sizes.collapsed + 'px');
          if (layout === 'side' && cloud) await expect(parent).toHaveCSS('background-color', bg);
          await configure({ isSidebarCompact: false });
        }
      }
      console.log('Shell parity', cloud ? 'Tencent Cloud' : 'Original', sizes);
    }
    await configure({ layout: 'mix', mode: 'light' });
    await page.evaluate(() => {
      const { __NDS_LAYOUT_STORE__: store } = window;
      store.adminTheme.change({ overrides: { '--td-size-13': '52px' } });
    });
    await expect(active).toHaveCSS('height', '52px');
    assert.deepEqual(await bounds(header), [0, 52]);
    await page.evaluate(() => window.scrollTo(0, 120));
    await expect.poll(() => bounds(sidebar)).toEqual([52, 780]);
    await configure({ isHeaderFixed: false });
    for (const y of [120, 20, 0]) {
      await page.evaluate(offset => window.scrollTo(0, offset), y);
      await expect.poll(() => bounds(sidebar)).toEqual([Math.max(0, 52 - y), 780]);
    }
    await configure({ showHeader: false });
    await checkTree('dashboard-base', 'rgb(0, 110, 255)', true);
    await expect.poll(() => bounds(sidebar)).toEqual([0, 780]);
    // A deep link must activate each navigation surface without filling expanded sidebar parents.
    await page.goto(new URL('/workspace/menu/level-4', url).href);
    await id('workspace-level-4-page').waitFor();
    await page.evaluate(() => {
      const { __NDS_LAYOUT_STORE__: store } = window;
      store.adminTheme.change({
        presetId: 'tencent-cloud',
        brandInput: '#006EFF',
        brandRegenerated: false,
        overrides: {}
      });
    });
    for (const mode of ['light', 'dark']) {
      const bg = await reference.evaluate(themeMode => {
        document.documentElement.setAttribute('theme-mode', themeMode);
        return getComputedStyle(document.querySelector('.t-menu__item')).backgroundColor;
      }, mode);
      for (const layout of ['side', 'mix', 'mix-vertical', 'dual-column', 'mix-horizontal', 'top']) {
        await configure({ layout, mode, splitMenu: true, showHeader: true, isSidebarCompact: false });
        if (layout !== 'side' && layout !== 'dual-column') await expect(active).toHaveCSS('background-color', bg);
        if (layout === 'dual-column' || layout === 'mix-horizontal') {
          await expect(id('rail-item-workspace')).toHaveCSS('background-color', bg);
        }
        if (layout !== 'top') {
          const leaf = id('nav-item-workspace-level-4');
          await expect(leaf).toBeVisible();
          await expect(leaf).toHaveCSS('background-color', bg);
          const ancestors = sidebar.locator('.t-submenu > .t-menu__item.t-is-active.t-is-opened');
          const depth = layout === 'side' ? 3 : 2;
          await expect(ancestors).toHaveCount(depth);
          for (let i = 0; i < depth; i++) {
            await expect(ancestors.nth(i)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
          }
        }
        if (layout === 'top' || layout === 'mix-horizontal') {
          for (const group of ['workspace', 'workspace-multi', 'workspace-third']) {
            await id('top-submenu-' + group).hover();
          }
          await expect(id('top-nav-item-workspace-level-4')).toHaveCSS('background-color', bg);
          await page.mouse.move(0, 500);
        }
      }
      console.log('Tencent Cloud four-level menu passed', mode);
    }
    assert.deepEqual(errors, []);
  } finally {
    await reference.close();
    await page.close();
  }
}
