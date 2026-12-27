import assert from 'node:assert/strict';
import { expect } from '@playwright/test';

const layouts = ['side', 'top', 'mix', 'dual-column', 'mix-vertical', 'mix-horizontal'];
const railLayouts = ['dual-column', 'mix-horizontal'];
const groups = { dashboard: ['仪表盘', 'dashboard'], workspace: ['工作台', 'app'], plugins: ['业务插件', 'extension'] };

async function geometry(page) {
  return page.evaluate(async () => {
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const rect = el => {
      const b = el.getBoundingClientRect();
      return [b.y, b.height];
    };
    const nodes = selector => [...document.querySelectorAll(selector)];
    const rows = nodes(
      '[data-testid=admin-sider] .t-menu > .t-menu__item, [data-testid=admin-sider] .t-menu > .t-submenu > .t-menu__item'
    );
    const buttons = nodes('.admin-rail-item');
    const paint = node =>
      node
        ? [
            getComputedStyle(node).backgroundColor,
            getComputedStyle(node).color,
            getComputedStyle(node.querySelector('svg') ?? node).color
          ]
        : null;
    const activeRail = buttons.find(el => el.getAttribute('aria-current') === 'true');
    const activeSide = rows.find(row => row.classList.contains('t-is-active') && row.querySelector('svg[data-admin-menu-icon="workspace-workbench"]'));
    const paintAnimations = [activeRail, activeSide].map(node =>
      node?.getAnimations({ subtree: true }).filter(animation =>
        ['running', 'pending'].includes(animation.playState) || animation.pending
      ).map(animation => ({ property: animation.transitionProperty ?? animation.animationName, currentTime: animation.currentTime })) ?? []);
    const moduleTitle = document.querySelector('.admin-module-title');
    return {
      marks: nodes('[data-testid=admin-brand-mark]').map(el => el.dataset.brandVariant),
      railLogoSize: nodes('[data-testid=admin-rail-brand] img').map(el => [
        el.getBoundingClientRect().width,
        el.getBoundingClientRect().height
      ]),
      rail: buttons.map(rect),
      side: rows.map(rect),
      brand: nodes('[data-testid=admin-rail-brand]').map(rect),
      logo: nodes('[data-testid=admin-sider] .t-menu__logo:not(:empty)').map(rect),
      labels: buttons.map(el => el.getAttribute('aria-label')),
      icons: buttons.map(el => {
        const icon = el.querySelector('svg[data-admin-menu-icon]');
        if (!icon) return null;
        const b = icon.getBoundingClientRect();
        return {
          key: icon.dataset.adminMenuIcon,
          className: icon.getAttribute('class'),
          width: b.width,
          height: b.height,
          painted: icon.querySelector('path, g, rect, circle') !== null
        };
      }),
      visibleLabels: nodes('.admin-rail-label').map(el => el.textContent.trim()),
      railPaint: paint(activeRail),
      paintAnimations,
      // Collapsed TDesign items render through a tooltip trigger, which may not forward the testid.
      // Locate the actual active leaf row by its still-rendered semantic SVG key.
      sidePaint: paint(activeSide),
      moduleTitleFits: !moduleTitle || moduleTitle.scrollWidth <= moduleTitle.clientWidth,
      selected: buttons
        .filter(el => el.getAttribute('aria-current') === 'true')
        .map(el => el.getAttribute('aria-label')),
      moduleTitle: document.querySelector('.admin-module-title')?.getAttribute('aria-label') ?? null,
      topIcons: nodes('[data-testid=admin-top-nav] svg[data-admin-menu-icon]').map(el => el.dataset.adminMenuIcon)
    };
  });
}

export async function verifyAdminRailGeometry(browser, url, { geometryOnly = false } = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [],
    records = [];
  const id = key => page.getByTestId(key);
  page.on('pageerror', err => errors.push(err.message));
  const configure = params =>
    page.evaluate(({ preset, custom, ...style }) => {
      const store = window.__NDS_LAYOUT_STORE__;
      store.adminTheme.cancel();
      store.adminTheme.change({
        presetId: preset,
        brandInput: preset === 'tencent-cloud' ? '#006EFF' : '#0052D9',
        brandRegenerated: false,
        overrides: custom
          ? {
              '--td-size-2': '7px',
              '--td-size-6': '19px',
              '--td-size-11': '42px',
              '--td-size-12': '46px',
              '--td-size-13': '52px',
              '--td-size-14': '60px'
            }
          : {}
      });
      store.applyStyleConfig({ splitMenu: true, sideMode: 'light', ...style }, { persist: false, immediate: true });
    }, params);
  const check = async params => {
    await configure(params);
    const dual = railLayouts.includes(params.layout);
    const sideBrand = params.layout === 'dual-column' || !params.showHeader;
    const label = JSON.stringify(params);
    if (dual) {
      await expect(id('rail-item-workspace')).toHaveAttribute('aria-current', 'true');
      let last, loggedTransition = false;
      try {
        await expect
          .poll(
            async () => {
              last = await geometry(page);
              const paintEqual = last.railPaint !== null && last.sidePaint !== null &&
                JSON.stringify(last.railPaint) === JSON.stringify(last.sidePaint);
              const paintSettled = last.paintAnimations.every(animations => animations.length === 0);
              if (paintEqual && !paintSettled && !loggedTransition) {
                loggedTransition = true;
                console.log('Rail paint equality during active transition', JSON.stringify({ params, paint: last.railPaint, animations: last.paintAnimations }));
              }
              return {
                geometry:
                  last.rail.length === 3 &&
                  last.side.length === 3 &&
                  last.rail.every(
                    ([y, h], i) => Math.abs(y - last.side[i][0]) < 0.1 && Math.abs(h - last.side[i][1]) < 0.1
                  ),
                paint: paintEqual,
                paintSettled,
                heading: last.moduleTitleFits
              };
            },
            { message: 'rail and official menu geometry, paint and heading fit ' + label }
          )
          .toEqual({ geometry: true, paint: true, paintSettled: true, heading: true });
      } catch (error) {
        console.error('Rail geometry failure evidence', JSON.stringify({ params, last }));
        throw error;
      }
    }
    const g = await geometry(page);
    assert.equal(g.marks.length, 1, label + ' exactly one product brand');
    if (dual) {
      assert.deepEqual(
        g.labels,
        Object.values(groups).map(([name]) => name),
        label
      );
      assert.deepEqual(g.selected, ['工作台'], label);
      assert.deepEqual(
        g.icons.map(i => i?.key),
        Object.keys(groups),
        label
      );
      for (const icon of g.icons) {
        assert.ok(icon.painted && icon.width >= 15.9 && icon.height >= 15.9, label);
        assert.ok(icon.className.split(' ').includes('t-icon-' + groups[icon.key][1]), label);
      }
      assert.equal(g.visibleLabels.length, params.showRailTitle ? 3 : 0, label);
      if (JSON.stringify(g.railPaint) !== JSON.stringify(g.sidePaint)) console.error('Rail post-poll paint evidence', JSON.stringify({ params, g }));
      assert.ok(g.paintAnimations.every(animations => animations.length === 0), label + ' actual paint settled');
      assert.deepEqual(g.railPaint, g.sidePaint, label + ' official active paint');
      await expect(id('admin-sider').locator('svg[data-admin-menu-icon="workspace-detail"]')).toHaveClass(
        /t-icon-file/
      );
      await expect(id('admin-sider').locator('svg[data-admin-menu-icon="workspace-workbench"]')).toHaveClass(
        /t-icon-work/
      );
      await expect(id('admin-sider').locator('svg[data-admin-menu-icon="workspace-multi"]')).toHaveClass(
        /t-icon-folder/
      );
      if (sideBrand) {
        assert.deepEqual(g.brand, g.logo, label + ' brand and module heading bounds');
        assert.deepEqual(g.marks, ['compact'], label);
        assert.deepEqual(g.railLogoSize, [[24, 24]], label + ' compact logo must retain painted geometry');
        assert.equal(g.moduleTitle, '工作台', label);
        assert.equal(g.moduleTitleFits, true, label + ' module title must fit');
        if (!params.isSidebarCompact) await expect(id('admin-module-heading')).toHaveText('工作台');
      } else {
        assert.equal(g.brand.length, 0, label);
        assert.equal(g.moduleTitle, null, label);
      }
    } else {
      assert.equal(g.rail.length, 0, label);
      assert.equal(g.moduleTitle, null, label);
    }
    if (params.showHeader && ['top', 'mix', 'mix-vertical', 'mix-horizontal'].includes(params.layout))
      assert.deepEqual(g.topIcons, Object.keys(groups), label);
    records.push({ params, ...g });
  };
  try {
    await page.goto(new URL('/workspace/workbench', url).href);
    await id('home-page').waitFor();
    assert.equal(await page.evaluate(() => window.__NDS_LAYOUT_STORE__.showRailTitle), false);
    for (const preset of ['tdesign-default', 'tencent-cloud'])
      for (const mode of ['light', 'dark'])
        for (const layout of layouts)
          for (const showHeader of [true, false])
            await check({ preset, mode, layout, showHeader, isSidebarCompact: false, showRailTitle: false });
    for (const preset of ['tdesign-default', 'tencent-cloud'])
      for (const mode of ['light', 'dark'])
        for (const layout of railLayouts)
          for (const showHeader of [true, false])
            for (const isSidebarCompact of [true, false])
              await check({ preset, mode, layout, showHeader, isSidebarCompact, showRailTitle: true, custom: true });
    for (const preset of ['tdesign-default', 'tencent-cloud'])
      for (const layout of railLayouts)
        for (const showHeader of [true, false])
          await check({
            preset,
            mode: 'light',
            sideMode: 'dark',
            layout,
            showHeader,
            isSidebarCompact: false,
            showRailTitle: false
          });
    await configure({
      preset: 'tdesign-default',
      mode: 'light',
      layout: 'dual-column',
      showHeader: true,
      isSidebarCompact: false,
      showRailTitle: false
    });
    await page.setViewportSize({ width: 980, height: 768 });
    await page.waitForFunction(() => window.__NDS_LAYOUT_STORE__.resolvedSidebarCompact);
    await check({
      preset: 'tdesign-default',
      mode: 'light',
      layout: 'dual-column',
      showHeader: true,
      isSidebarCompact: true,
      showRailTitle: false
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await configure({
      preset: 'tdesign-default',
      mode: 'light',
      layout: 'dual-column',
      showHeader: true,
      isSidebarCompact: false,
      showRailTitle: false
    });
    // The tooltip retains the complete label even when the button has no visible text.
    await id('rail-item-plugins').hover();
    await expect(page.locator('.t-popup__content').filter({ hasText: '业务插件' })).toBeVisible();
    await page.mouse.move(1000, 500);
    if (geometryOnly) { assert.deepEqual(errors, []); console.log('Admin rail geometry-only', JSON.stringify({cases:records.length,errors})); return; }
    // Actual controls, persistence, keyboard navigation and dynamic module context.
    // Geometry setup above is deliberately preview-only. Persist the intended initial
    // layout explicitly; the rail-title action must not implicitly save unrelated preview fields.
    assert.equal(await page.evaluate(() => window.__NDS_LAYOUT_STORE__.applyStyleConfig({
      layout: 'dual-column', splitMenu: true, mode: 'light', sideMode: 'light',
      showHeader: true, isSidebarCompact: false, showRailTitle: false
    }, { immediate: true })), true);
    await id('open-settings-btn').click();
    await id('switch-rail-title').click();
    await page.keyboard.press('Escape');
    await expect(id('rail-item-workspace').locator('.admin-rail-label')).toBeVisible();
    const persistedTitle = () => page.evaluate(() => {
      const store = window.__NDS_LAYOUT_STORE__;
      const keys = Object.keys(localStorage).filter(key => key.startsWith('nds:theme:') && key.endsWith(':__root__:' + store.activeUserId));
      return { visual: store.showRailTitle, errors: store.persistenceError, records: keys.map(key => ({ key, showRailTitle: JSON.parse(localStorage.getItem(key)).showRailTitle })) };
    });
    // An optimistic UI update precedes the Web Locks transaction. Reload only
    // after the actual current-account record is committed, not just visible.
    const beforeReload = await persistedTitle();
    console.log('Rail title before durable wait', JSON.stringify(beforeReload));
    await expect.poll(async () => {
      const state = await persistedTitle();
      return { visual: state.visual, error: state.errors, records: state.records.map(record => record.showRailTitle) };
    }, {message:'rail title committed to current scoped browser record'}).toEqual({visual:true,error:'',records:[true]});
    console.log('Rail title committed before reload', JSON.stringify(await persistedTitle()));
    await page.reload();
    try { await expect(id('rail-item-workspace').locator('.admin-rail-label')).toBeVisible(); }
    catch (error) { console.error('Rail title after reload', JSON.stringify(await persistedTitle())); throw error; }
    await id('rail-item-plugins').focus();
    await page.keyboard.press('Enter');
    await expect(id('rail-item-plugins')).toHaveAttribute('aria-current', 'true');
    await expect(id('admin-module-heading')).toHaveText('业务插件');
    await expect(id('nav-item-demo-map.view').locator('svg[data-admin-menu-icon]')).toHaveClass(/t-icon-map/);
    await expect(id('nav-item-demo-dispatch.view').locator('svg[data-admin-menu-icon]')).toHaveClass(/t-icon-swap/);
    await id('host-brand').click();
    await id('dashboard-base-page').waitFor();
    await expect(id('admin-module-heading')).toHaveText('仪表盘');
    await page.evaluate(() => window.__NDS_AUTH_STORE__.setSession('operator-bob', ['map:read']));
    assert.equal(await page.evaluate(() => window.__NDS_LAYOUT_STORE__.showRailTitle), false);
    await page.evaluate(() => window.__NDS_AUTH_STORE__.setSession('operator-alice', ['map:read', 'map:admin']));
    assert.equal(await page.evaluate(() => window.__NDS_LAYOUT_STORE__.showRailTitle), true);
    assert.deepEqual(errors, []);
    console.log('Admin rail geometry passed', JSON.stringify({ cases: records.length, records, errors }));
  } finally {
    await page.close();
  }
}
