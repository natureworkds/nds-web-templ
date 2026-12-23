<template>
  <t-drawer
    :visible="layoutStore.settingDrawerVisible"
    header="页面配置"
    size="408px"
    :footer="false"
    data-testid="setting-drawer"
    @close="layoutStore.setSettingDrawerVisible(false)"
  >
    <div class="flex flex-col gap-6 pb-4">
      <!-- 1. Official recommended themes -->
      <section class="flex flex-col gap-3">
        <div class="text-sm font-medium text-[var(--td-text-color-primary)]">官方推荐主题</div>
        <div class="grid grid-cols-2 gap-3">
          <button
            v-for="preset in OFFICIAL_RECOMMENDED_THEMES"
            :key="preset.id"
            type="button"
            class="flex items-center gap-2.5 p-2.5 rounded border cursor-pointer bg-[var(--td-bg-color-container)] text-left transition-colors"
            :class="
              layoutStore.brandTheme === preset.color && layoutStore.mode === preset.mode
                ? 'border-[var(--td-brand-color)] text-[var(--td-brand-color)]'
                : 'border-[var(--td-component-stroke)] text-[var(--td-text-color-primary)]'
            "
            :data-testid="`official-theme-${preset.id}`"
            @click="layoutStore.applyStyleConfig({ brandTheme: preset.color, mode: preset.mode }, { immediate: true })"
          >
            <span class="w-4 h-4 rounded-full shrink-0" :style="{ backgroundColor: preset.color }" />
            <span class="text-xs font-medium">{{ preset.label }}</span>
          </button>
        </div>
      </section>

      <!-- 2. Theme mode: light / dark / auto -->
      <section class="flex flex-col gap-3">
        <div class="text-sm font-medium text-[var(--td-text-color-primary)]">主题模式</div>
        <div class="grid grid-cols-3 gap-3">
          <button
            v-for="item in modeOptions"
            :key="item.value"
            type="button"
            class="flex flex-col items-center gap-2 p-2.5 rounded border cursor-pointer bg-[var(--td-bg-color-container)] transition-colors"
            :class="
              layoutStore.mode === item.value
                ? 'border-[var(--td-brand-color)] text-[var(--td-brand-color)] font-medium'
                : 'border-[var(--td-component-stroke)] text-[var(--td-text-color-secondary)]'
            "
            :data-testid="`theme-mode-${item.value}`"
            @click="layoutStore.setThemeMode(item.value)"
          >
            <span class="w-full h-7 rounded border border-[var(--td-component-stroke)]" :style="item.previewStyle" />
            <span class="text-xs">{{ item.label }}</span>
          </button>
        </div>
      </section>

      <!-- 3. Brand color presets + custom color picker -->
      <section class="flex flex-col gap-3">
        <div class="flex items-center justify-between">
          <span class="text-sm font-medium text-[var(--td-text-color-primary)]">主题色</span>
          <span class="text-xs font-mono text-[var(--td-text-color-secondary)]" data-testid="brand-color-hex">
            {{ layoutStore.brandTheme }}
          </span>
        </div>
        <div class="flex items-center gap-2.5 flex-wrap">
          <button
            v-for="(hex, idx) in NDS_BRAND_COLOR_PRESETS"
            :key="hex"
            type="button"
            class="w-7 h-7 rounded-full border-2 cursor-pointer flex items-center justify-center transition-transform"
            :style="{
              backgroundColor: hex,
              borderColor: layoutStore.brandTheme === hex ? 'var(--td-text-color-primary)' : 'transparent'
            }"
            :aria-label="`主题色 ${hex}`"
            :data-testid="`brand-preset-${idx}`"
            @click="layoutStore.setBrandTheme(hex, true)"
          />
          <label
            class="w-7 h-7 rounded-full border border-[var(--td-component-stroke)] cursor-pointer overflow-hidden flex items-center justify-center"
            title="自定义主题色"
          >
            <input
              type="color"
              class="w-10 h-10 border-0 p-0 cursor-pointer bg-transparent"
              :value="layoutStore.brandTheme"
              data-testid="brand-color-picker"
              @input="onColorPickerInput"
            />
          </label>
        </div>
      </section>

      <!-- 4. Navigation layouts (all 6 from LAYOUT_REGISTRY) -->
      <section class="flex flex-col gap-3">
        <div class="text-sm font-medium text-[var(--td-text-color-primary)]">导航布局</div>
        <div class="grid grid-cols-3 gap-2.5">
          <button
            v-for="opt in ADMIN_LAYOUT_LIST"
            :key="opt.mode"
            type="button"
            class="flex flex-col items-center gap-1.5 p-2 rounded border cursor-pointer bg-[var(--td-bg-color-container)] transition-colors"
            :class="
              layoutStore.layout === opt.mode
                ? 'border-[var(--td-brand-color)] text-[var(--td-brand-color)] font-medium'
                : 'border-[var(--td-component-stroke)] text-[var(--td-text-color-secondary)]'
            "
            :data-testid="`layout-option-${opt.mode}`"
            @click="layoutStore.setLayout(opt.mode)"
          >
            <span class="w-full h-10 rounded bg-[var(--td-bg-color-page)] border border-[var(--td-component-stroke)] flex overflow-hidden">
              <span
                v-if="opt.sideNav === 'dual-rail'"
                class="w-2 h-full bg-[var(--td-brand-color)] shrink-0"
              />
              <span
                v-if="opt.sideNav !== 'none'"
                class="w-4 h-full bg-[var(--td-bg-color-secondarycontainer)] border-r border-[var(--td-component-stroke)] shrink-0"
              />
              <span class="flex-1 flex flex-col">
                <span
                  class="h-2.5 w-full"
                  :class="opt.topNav !== 'none' ? 'bg-[var(--td-brand-color-light)]' : 'bg-[var(--td-bg-color-container)]'"
                />
                <span class="flex-1" />
              </span>
            </span>
            <span class="text-xs">{{ opt.label }}</span>
          </button>
        </div>
      </section>

      <!-- 5. Element visibility toggles -->
      <section class="flex flex-col gap-3">
        <div class="text-sm font-medium text-[var(--td-text-color-primary)]">元素开关</div>
        <div class="flex flex-col gap-2.5">
          <div class="flex items-center justify-between text-sm">
            <span>显示顶栏</span>
            <t-switch
              :value="layoutStore.showHeader"
              data-testid="switch-show-header"
              @change="(v: unknown) => layoutStore.applyStyleConfig({ showHeader: Boolean(v) })"
            />
          </div>
          <div class="flex items-center justify-between text-sm">
            <span>显示面包屑</span>
            <t-switch
              :value="layoutStore.showBreadcrumb"
              data-testid="switch-show-breadcrumb"
              @change="(v: unknown) => layoutStore.applyStyleConfig({ showBreadcrumb: Boolean(v) })"
            />
          </div>
          <div class="flex items-center justify-between text-sm">
            <span>使用多标签页</span>
            <t-switch
              :value="layoutStore.isUseTabsRouter"
              data-testid="switch-use-tabs"
              @change="(v: unknown) => layoutStore.applyStyleConfig({ isUseTabsRouter: Boolean(v) })"
            />
          </div>
          <div class="flex items-center justify-between text-sm">
            <span>显示页脚</span>
            <t-switch
              :value="layoutStore.showFooter"
              data-testid="switch-show-footer"
              @change="(v: unknown) => layoutStore.applyStyleConfig({ showFooter: Boolean(v) })"
            />
          </div>
          <div class="flex items-center justify-between text-sm">
            <span>分割菜单（混合布局）</span>
            <t-switch
              :value="layoutStore.splitMenu"
              :disabled="!isMixLayout"
              data-testid="switch-split-menu"
              @change="(v: unknown) => layoutStore.applyStyleConfig({ splitMenu: Boolean(v) })"
            />
          </div>
        </div>
      </section>

      <!-- 6. Actions -->
      <section class="flex flex-col gap-2 pt-2 border-t border-[var(--td-component-stroke)]">
        <div class="flex items-center gap-2">
          <t-button theme="primary" block data-testid="copy-theme-config-btn" @click="copyConfigJson">
            复制配置项
          </t-button>
          <t-button variant="outline" block data-testid="reset-theme-btn" @click="handleReset">
            恢复默认
          </t-button>
        </div>
        <div v-if="copyFeedback" class="text-xs text-[var(--td-text-color-secondary)]" data-testid="copy-config-feedback">
          {{ copyFeedback }}
        </div>
      </section>
    </div>
  </t-drawer>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  NDS_BRAND_COLOR_PRESETS,
  OFFICIAL_RECOMMENDED_THEMES,
  type ThemeModePreference
} from '../../config/style';
import { useLayoutStore } from '../../stores/layout';
import { ADMIN_LAYOUT_LIST } from './layout-registry';

const layoutStore = useLayoutStore();
const copyFeedback = ref('');

const modeOptions: Array<{ value: ThemeModePreference; label: string; previewStyle: Record<string, string> }> = [
  { value: 'light', label: '浅色', previewStyle: { background: '#f5f7fa' } },
  { value: 'dark', label: '深色', previewStyle: { background: '#181818' } },
  { value: 'auto', label: '跟随系统', previewStyle: { background: 'linear-gradient(135deg, #f5f7fa 50%, #181818 50%)' } }
];

const isMixLayout = computed(() => layoutStore.layout === 'mix' || layoutStore.layout === 'mix-vertical');

function onColorPickerInput(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  layoutStore.setBrandTheme(value, false);
}

async function copyConfigJson() {
  const json = layoutStore.exportStyleConfigJson();
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(json);
      copyFeedback.value = '已复制配置 JSON 到剪贴板';
      return;
    }
    throw new Error('Clipboard API unavailable');
  } catch {
    copyFeedback.value = `剪贴板不可用，当前配置：${json.replace(/\s+/g, ' ')}`;
  }
}

function handleReset() {
  layoutStore.resetStyleConfig();
  copyFeedback.value = '已恢复默认主题配置';
}
</script>
