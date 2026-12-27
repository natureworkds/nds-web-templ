<template>
  <div
    class="nds-admin-shell"
    data-shell="admin"
    :data-admin-preset="state.presetId"
    :data-layout-mode="state.layout"
    :style="themeStyle"
    data-testid="admin-shell"
  >
    <!-- Full-width Header (top / mix / mix-horizontal) -->
    <AdminHeader
      v-if="state.showHeader && cap.headerScope === 'full-width'"
      header-scope="full-width"
      :top-items="sliced.topItems"
      :search-items="navigation.items"
      :active-root-key="sliced.activeRootKey"
      :active-leaf-key="sliced.activeLeafKey"
      :top-nav-mode="cap.topNav"
      :has-top-nav="cap.topNav !== 'none'"
    />

    <div class="nds-admin-row">
      <!-- Official Sider & optional Dual Rail -->
      <AdminSider
        :header-scope="cap.headerScope"
        :show-dual-rail="cap.sideNav === 'dual-rail'"
        :show-sub-sider="sliced.showSubSider"
        :rail-items="sliced.railItems"
        :side-items="sliced.sideItems"
        :active-root-key="sliced.activeRootKey"
        :active-root-label="sliced.activeRootLabel"
        :active-leaf-key="sliced.activeLeafKey"
      />

      <!-- Right content column -->
      <div class="nds-admin-column">
        <!-- Content-only Header (side / dual-column / mix-vertical) -->
        <AdminHeader
          v-if="state.showHeader && cap.headerScope === 'content-only'"
          header-scope="content-only"
          :top-items="sliced.topItems"
          :search-items="navigation.items"
          :active-root-key="sliced.activeRootKey"
          :active-leaf-key="sliced.activeLeafKey"
          :top-nav-mode="cap.topNav"
          :has-top-nav="cap.topNav !== 'none'"
        />

        <AdminTabs v-if="state.isUseTabsRouter" />

        <!-- Main content container with official 24px padding & optional breadcrumb/footer -->
        <main class="nds-admin-main">
          <t-breadcrumb v-if="state.showBreadcrumb" data-testid="admin-breadcrumb">
            <t-breadcrumb-item v-for="crumb in breadcrumbs" :key="crumb">
              {{ crumb }}
            </t-breadcrumb-item>
          </t-breadcrumb>

          <div class="nds-admin-content">
            <slot />
          </div>

          <footer
            v-if="state.showFooter && !state.isFooterAside"
            class="nds-admin-footer"
            data-testid="admin-footer"
          >
            {{ chrome.footerText }}
          </footer>
        </main>
      </div>
    </div>

    <footer
      v-if="state.showFooter && state.isFooterAside"
      class="nds-admin-footer nds-admin-footer-wide"
      data-testid="admin-footer"
    >
      {{ chrome.footerText }}
    </footer>

    <!-- Floating Settings trigger when header is hidden -->
    <t-tooltip v-if="!state.showHeader && state.settingsEnabled!==false" content="打开页面配置" placement="left">
      <t-button
        theme="primary"
        shape="square"
        class="nds-admin-floating-settings"
        aria-label="打开页面配置"
        data-testid="floating-settings-btn"
        @click="actions.setSettingDrawerVisible(true)"
      >
        <template #icon>
          <SettingIcon size="var(--nds-admin-chrome-icon-size)" />
        </template>
      </t-button>
    </t-tooltip>

    <slot name="theme-workbench" />
    <SettingDrawer v-if="state.settingsEnabled!==false" />
  </div>
</template>

<script setup lang="ts">
import { SettingIcon } from 'tdesign-icons-vue-next';
import { computed } from 'vue';
import AdminHeader from './AdminHeader.vue';
import AdminSider from './AdminSider.vue';
import AdminTabs from './AdminTabs.vue';
import SettingDrawer from './SettingDrawer.vue';
import { LAYOUT_REGISTRY } from '@nds/shell/layout';
import { sliceMenuTree } from '@nds/shell/navigation';
import { provideAdminShell, type AdminShellProps } from './context';

const props = defineProps<AdminShellProps>();
provideAdminShell(props);
const navigationMode = computed(() => {
  const mode = props.state.layout;
  const { sideNav, menuSplit } = LAYOUT_REGISTRY[mode];
  return !props.state.showHeader && (sideNav === 'none' || menuSplit === 'top-to-side') ? 'side' : mode;
});
const cap = computed(() => LAYOUT_REGISTRY[navigationMode.value]);
const sliced = computed(() => sliceMenuTree(
  props.navigation.items, navigationMode.value, props.navigation.current.path,
  props.state.layoutExt.hideSubWhenEmpty, props.state.splitMenu, props.navigation.current.routeName
));
const breadcrumbs = computed(() => props.navigation.breadcrumbs);
</script>

<style lang="less" src="./admin-chrome.less"></style>
