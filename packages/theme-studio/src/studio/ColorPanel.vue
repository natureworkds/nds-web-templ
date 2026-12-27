<template>
  <section class="studio-panel">
    <h4>主题色</h4>
    <div class="brand-presets">
      <button
        v-for="item in DEFAULT_COLORS"
        :key="item.value"
        type="button"
        :aria-label="item.name"
        :style="{ background: item.value }"
        :aria-pressed="profile.brandInput === item.value"
        @click="brand(item.value)"
      />
      <!-- Reopen the same static palette immediately so a rapid re-hover cancels its leave transition; the Studio still owns its lifetime. -->
      <t-popup v-model:visible="moreVisible" trigger="hover" placement="left" :attach="attach" :delay="[0, 150]">
        <button class="more-colors" type="button" aria-label="官方推荐和场景推荐" />
        <template #content>
          <h4>官方推荐</h4>
          <div class="brand-presets">
            <button
              v-for="item in RECOMMEND_COLORS"
              :key="item.value"
              type="button"
              :title="item.name"
              :aria-label="item.name"
              :style="{ background: item.value }"
              @click="brand(item.value)"
            />
          </div>
          <h4>场景推荐</h4>
          <div class="brand-presets">
            <button
              v-for="item in SCENE_COLORS"
              :key="item.value"
              type="button"
              :title="item.name"
              :aria-label="item.name"
              :style="{ background: item.value }"
              @click="brand(item.value)"
            />
          </div>
        </template>
      </t-popup>
    </div>
    <div class="brand-card">
      <div :style="{ background: displayColor }" class="brand-format">
        <div>HSV: ({{ format('hsv') }})</div>
        <div>RGB: ({{ format('rgb') }})</div>
      </div>
      <div class="brand-label">
        <div>
          <strong>自定义主题颜色</strong>
          <br />
          HEX: {{ displayColor }}
        </div>
        <button type="button" class="copy-color" aria-label="复制主题色" @click="copy(displayColor)">
          <FileCopyIcon />
        </button>
        <ColorEditor label="自定义品牌颜色" :value="profile.brandInput" @change="brand" />
      </div>
    </div>
    <t-radio-group :value="profile.brandStrategy" @change="strategy">
      <t-radio-button value="retain-input">保留输入</t-radio-button>
      <t-radio-button value="recommended">智能推荐</t-radio-button>
    </t-radio-group>
    <GradePalette type="brand" :count="10" :semantic="brandKeys" />
    <details v-for="item in categories" :key="item.type" :data-testid="'color-' + item.type">
      <summary>
        <span class="summary-color" :style="{ background: mainColor(item.type) }" />
        {{ item.label }}
      </summary>
      <div class="brand-label">
        <ColorEditor
          :label="item.label + '基色'"
          :value="mainColor(item.type)"
          @change="functional(item.type, $event)"
        />
        <code>{{ mainColor(item.type) }}</code>
        <button type="button" class="copy-color" :aria-label="'复制' + item.label" @click="copy(mainColor(item.type))">
          <FileCopyIcon />
        </button>
        <t-button size="small" variant="text" @click="restore(item.type)">重置</t-button>
      </div>
      <label v-if="item.type === 'gray'" class="neutral-link">
        关联主题色
        <t-switch :value="profile.neutralLinked" data-testid="studio-neutral" @change="linkNeutral" />
      </label>
      <GradePalette :type="item.type" :count="item.type === 'gray' ? 14 : 10" :semantic="FUNCTION_TOKENS[item.type]" />
    </details>
  </section>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue';
import { compileAdminTokens, resolveToken, formatHexColor } from '@nds/theme-core';
import { FileCopyIcon } from 'tdesign-icons-vue-next';
import { DEFAULT_COLORS, RECOMMEND_COLORS, SCENE_COLORS, FUNCTION_TOKENS, type FunctionColorType } from '@nds/theme-core/official';
import { useStudio } from './use-studio';
import ColorEditor from './ColorEditor.vue';
import GradePalette from './GradePalette.vue';
const { profile, value, change, clearTokens, attach } = useStudio();
const brandKeys = ['light', 'focus', 'disabled', 'hover', '', 'active'].map(
  k => '--td-brand-color' + (k ? '-' + k : '')
);
const categories: { type: FunctionColorType; label: string }[] = [
  { type: 'gray', label: '中性色' },
  { type: 'success', label: '成功色' },
  { type: 'error', label: '错误色' },
  { type: 'warning', label: '警告色' }
];
const moreVisible = ref(false);
const displayColor = computed(() =>
  profile.value.brandStrategy === 'retain-input'
    ? profile.value.brandInput
    : (resolveToken(compileAdminTokens(profile.value, 'light'), '--td-brand-color') ?? profile.value.brandInput)
);
function copy(value: string) {
  void navigator.clipboard.writeText(value).catch(() => undefined);
}
function format(type: 'rgb' | 'hsv') {
  return formatHexColor(displayColor.value, type);
}
function brand(hex: string) {
  moreVisible.value = false;
  clearTokens('--td-brand-color-', { brandInput: hex, brandRegenerated: true });
}
function strategy(val: string | number | boolean) {
  clearTokens('--td-brand-color-', {
    brandStrategy: val === 'retain-input' ? 'retain-input' : 'recommended',
    brandRegenerated: true
  });
}
function mainColor(type: FunctionColorType) {
  return type === 'gray'
    ? (profile.value.neutralBase ?? value('--td-gray-color-4'))
    : (profile.value[type] ?? value('--td-' + type + '-color'));
}
function functional(type: FunctionColorType, hex: string) {
  clearTokens(
    '--td-' + type + '-color-',
    type === 'gray' ? { neutralBase: hex, neutralLinked: false } : { [type]: hex }
  );
}
function restore(type: FunctionColorType) {
  clearTokens(
    '--td-' + type + '-color-',
    type === 'gray' ? { neutralBase: null, neutralLinked: false } : { [type]: null }
  );
}
function linkNeutral(v: string | number | boolean) {
  clearTokens('--td-gray-color-', { neutralLinked: Boolean(v) });
}
</script>
<style scoped>
.copy-color {
  background: transparent;
  border: 0;
  color: var(--td-text-color-secondary);
  cursor: pointer;
}
.brand-presets {
  display: grid;
  grid-template-columns: repeat(4, 48px);
  gap: 8px;
}
.brand-presets button,
.more-colors {
  width: 48px;
  height: 48px;
  border: 1px solid var(--td-component-stroke);
  border-radius: 6px;
  cursor: pointer;
}
.brand-presets button[aria-pressed='true'] {
  outline: 2px solid var(--td-brand-color);
  outline-offset: 2px;
}
.more-colors {
  background: conic-gradient(from 90deg, #d8b6ff, #ffc4b2, #f5a33e, #b6dbff, #d8b6ff);
}
.brand-card {
  border: 2px solid var(--td-brand-color);
  padding: 3px;
  border-radius: 8px;
  margin: 12px 0;
}
.brand-format {
  font: 12px monospace;
  border-radius: 5px;
  padding: 5px;
  color: #fff;
  min-height: 40px;
}
.brand-label,
.neutral-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 0;
}
summary {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  padding: 12px 0;
}
summary::after {
  content: '⌄';
  margin-left: auto;
}
details {
  border-top: 1px solid var(--td-component-stroke);
  margin-top: 12px;
}
.summary-color {
  width: 48px;
  height: 48px;
  border-radius: 6px;
  border: 1px solid var(--td-component-stroke);
}
</style>
