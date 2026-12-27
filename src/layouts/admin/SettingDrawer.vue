<template>
  <t-drawer
    :visible="layoutStore.settingDrawerVisible"
    header="页面配置"
    size="408px"
    :footer="false"
    data-testid="setting-drawer"
    @close="layoutStore.setSettingDrawerVisible(false)"
  >
    <div class="settings">
      <section>
        <h3>主题模式</h3>
        <div class="setting-grid">
          <button
            v-for="item in modeOptions"
            :key="item.value"
            type="button"
            class="preview-choice"
            :aria-pressed="layoutStore.mode === item.value"
            :data-testid="`theme-mode-${item.value}`"
            @click="layoutStore.setThemeMode(item.value)"
          >
            <img :src="item.src" alt="" />
            <span>{{ item.label }}</span>
          </button>
        </div>
      </section>

      <section>
        <h3>主题色</h3>
        <div class="color-row">
          <button
            v-for="(hex, idx) in NDS_BRAND_COLOR_PRESETS"
            :key="hex"
            type="button"
            class="color-choice"
            :aria-pressed="layoutStore.brandTheme === hex"
            :aria-label="`主题色 ${hex}`"
            :data-testid="`brand-preset-${idx}`"
            @click="layoutStore.setBrandTheme(hex, true)"
          >
            <span :style="{ background: hex }" />
          </button>
          <t-popup trigger="click" placement="bottom-right" destroy-on-close :overlay-style="{ padding: 0 }">
            <button
              type="button"
              class="color-choice"
              aria-label="自定义主题色"
              data-testid="open-custom-color"
              :aria-pressed="!NDS_BRAND_COLOR_PRESETS.includes(layoutStore.brandTheme)"
            >
              <span class="custom-color" />
            </button>
            <template #content>
              <t-color-picker-panel
                :value="layoutStore.brandTheme"
                :color-modes="['monochrome']"
                format="HEX"
                :swatch-colors="[]"
                @change="onColorChange"
              />
            </template>
          </t-popup>
        </div>
        <div class="flex items-center justify-between gap-3 mt-2">
          <span class="text-xs text-[var(--td-text-color-secondary)]" data-testid="brand-color-hex">
            {{ layoutStore.brandTheme }}
          </span>
          <t-input
            v-model="hexInput"
            class="max-w-30"
            size="small"
            aria-label="输入 HEX 主题色"
            data-testid="brand-color-picker"
            @change="onHexInput"
          />
        </div>
        <div class="flex items-center gap-2 mt-2">
          <span class="text-xs text-[var(--td-text-color-secondary)]">推荐主题色</span>
          <t-button
            v-for="preset in OFFICIAL_RECOMMENDED_THEMES"
            :key="preset.id"
            variant="outline"
            size="small"
            :theme="layoutStore.brandTheme === preset.color && layoutStore.mode === preset.mode ? 'primary' : 'default'"
            :data-testid="`official-theme-${preset.id}`"
            @click="layoutStore.applyStyleConfig({ brandTheme: preset.color, mode: preset.mode }, { immediate: true })"
          >
            {{ preset.label }}
          </t-button>
        </div>
      </section>

      <section>
        <h3>导航布局</h3>
        <div class="setting-grid">
          <button
            v-for="opt in ADMIN_LAYOUT_LIST"
            :key="opt.mode"
            type="button"
            class="preview-choice"
            :aria-pressed="layoutStore.layout === opt.mode"
            :data-testid="`layout-option-${opt.mode}`"
            @click="layoutStore.setLayout(opt.mode)"
          >
            <span class="layout-thumb" :class="`layout-${opt.mode}`">
              <i class="thumb-rail" v-if="opt.sideNav === 'dual-rail'" />
              <i class="thumb-sider" v-if="opt.sideNav !== 'none'" />
              <i class="thumb-header" />
              <i class="thumb-body">
                <i />
                <i />
                <i />
              </i>
            </span>
            <span>{{ opt.label }}</span>
          </button>
        </div>
      </section>

      <section class="settings-elements">
        <h3>页面元素</h3>
        <div class="setting-row">
          <span>
            侧边栏主题
            <t-tooltip content="全局深色时侧栏随主题变暗，回到浅色后恢复独立侧栏偏好" placement="left">
              <span aria-label="侧边栏主题说明">ⓘ</span>
            </t-tooltip>
          </span>
          <t-radio-group
            :value="layoutStore.resolvedSideMode"
            :disabled="layoutStore.resolvedMode === 'dark'"
            size="small"
            @change="v => layoutStore.applyStyleConfig({ sideMode: v === 'dark' ? 'dark' : 'light' })"
          >
            <t-radio-button value="light" data-testid="side-mode-light">浅色</t-radio-button>
            <t-radio-button value="dark" data-testid="side-mode-dark">深色</t-radio-button>
          </t-radio-group>
        </div>
        <div v-for="item in switches" :key="item.key" class="setting-row">
          <label :for="`setting-${item.key}`">{{ item.label }}</label>
          <t-switch
            :id="`setting-${item.key}`"
            :value="layoutStore[item.key]"
            :disabled="item.disabled"
            :aria-label="item.label"
            :data-testid="item.testId"
            @change="v => layoutStore.applyStyleConfig({ [item.key]: Boolean(v) })"
          />
        </div>
      </section>

      <section class="setting-actions">
        <p>配置会保存到当前应用和用户的浏览器，复制配置可用于修改项目默认值。</p>
        <p v-if="layoutStore.persistenceCoordination === 'single-tab'" role="status">当前环境仅提供单标签保存保障，请勿同时在多个标签修改配置。</p>
        <p v-if="layoutStore.persistenceError" role="status">{{ layoutStore.persistenceError }}</p>
        <t-space>
          <t-button theme="primary" variant="text" data-testid="copy-theme-config-btn" @click="copyConfigJson">
            复制配置项
          </t-button>
          <t-button variant="outline" data-testid="reset-theme-btn" @click="handleReset">恢复默认</t-button>
        </t-space>
        <div
          v-if="copyFeedback"
          class="break-all text-xs text-[var(--td-text-color-secondary)]"
          data-testid="copy-config-feedback"
        >
          {{ copyFeedback }}
        </div>
      </section>
    </div>
  </t-drawer>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import autoIcon from '../../assets/imgs/starter-setting-auto.svg';
import darkIcon from '../../assets/imgs/starter-setting-dark.svg';
import lightIcon from '../../assets/imgs/starter-setting-light.svg';
import {
  HEX_COLOR_RE,
  NDS_BRAND_COLOR_PRESETS,
  OFFICIAL_RECOMMENDED_THEMES,
  type StyleConfig,
  type ThemeModePreference
} from '../../config/style';
import { useLayoutStore } from '../../stores/layout';
import { ADMIN_LAYOUT_LIST, LAYOUT_REGISTRY } from './layout-registry';

const layoutStore = useLayoutStore();
const copyFeedback = ref('');
const hexInput = ref(layoutStore.brandTheme);
watch(
  () => layoutStore.brandTheme,
  value => (hexInput.value = value)
);

const modeOptions: Array<{ value: ThemeModePreference; label: string; src: string }> = [
  { value: 'light', label: '浅色', src: lightIcon },
  { value: 'dark', label: '深色', src: darkIcon },
  { value: 'auto', label: '跟随系统', src: autoIcon }
];

type BooleanKey = { [K in keyof StyleConfig]: StyleConfig[K] extends boolean ? K : never }[keyof StyleConfig];
interface SwitchOption {
  key: BooleanKey;
  label: string;
  testId: string;
  disabled?: boolean;
}
const switches = computed<SwitchOption[]>(() => {
  const cap = LAYOUT_REGISTRY[layoutStore.layout];
  const noSider = cap.sideNav === 'none';
  return [
    {
      key: 'splitMenu',
      label: '分割菜单（混合布局）',
      testId: 'switch-split-menu',
      disabled: cap.menuSplit !== 'top-to-side'
    },
    {
      key: 'showRailTitle',
      label: '一级导航显示名称',
      testId: 'switch-rail-title',
      disabled: cap.sideNav !== 'dual-rail'
    },
    { key: 'isSidebarFixed', label: '固定侧边栏', testId: 'switch-sidebar-fixed', disabled: noSider },
    { key: 'isHeaderFixed', label: '固定顶栏', testId: 'switch-header-fixed', disabled: !layoutStore.showHeader },
    { key: 'isSidebarCompact', label: '折叠侧边栏', testId: 'switch-sidebar-compact', disabled: noSider },
    { key: 'menuAutoCollapsed', label: '自动收起其他菜单', testId: 'switch-menu-mutex', disabled: noSider },
    { key: 'showHeader', label: '显示顶栏', testId: 'switch-show-header' },
    { key: 'showBreadcrumb', label: '显示面包屑', testId: 'switch-show-breadcrumb' },
    { key: 'isUseTabsRouter', label: '使用多标签页', testId: 'switch-use-tabs' },
    { key: 'showFooter', label: '显示页脚', testId: 'switch-show-footer' },
    { key: 'isFooterAside', label: '页脚占满整行', testId: 'switch-footer-aside', disabled: !layoutStore.showFooter }
  ];
});

function onColorChange(value: string) {
  layoutStore.setBrandTheme(value, false);
}
function onHexInput(value: string | number) {
  const color = String(value).trim();
  if (HEX_COLOR_RE.test(color)) layoutStore.setBrandTheme(color);
}
async function copyConfigJson() {
  const json = layoutStore.exportStyleConfigJson();
  try {
    await navigator.clipboard.writeText(json);
    copyFeedback.value = '已复制配置 JSON 到剪贴板';
  } catch {
    copyFeedback.value = `剪贴板不可用，当前配置：${json.replace(/\s+/g, ' ')}`;
  }
}
async function handleReset() {
  const saved = await layoutStore.resetStyleConfig();
  hexInput.value = layoutStore.brandTheme;
  copyFeedback.value = saved ? '已恢复默认主题配置' : '恢复默认未保存';
}
</script>

<style scoped lang="less" src="./setting-drawer.less"></style>
