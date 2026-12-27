<template>
  <section class="studio-panel">
    <h4>字号</h4>
    <PresetSelector
      test-id="studio-font-preset"
      :value="fontPreset"
      :options="FONT_SIZE_OPTIONS"
      left="A"
      right="A"
      @change="chooseFont"
    />
    <t-radio-group v-model="display">
      <t-radio-button value="step">阶梯模式</t-radio-button>
      <t-radio-button value="token">Token模式</t-radio-button>
    </t-radio-group>
    <div v-for="group in fontGroups" :key="group.keys.join(',')" class="token-row">
      <div :style="{ fontSize: group.size + 'px' }" class="font-sample">Aa</div>
      <div>
        <code v-for="key in group.keys" :key="key">
          {{ key.replace('--td-font-size-', '') }}
          <br />
        </code>
      </div>
      <t-input-number
        :value="group.size"
        :min="1"
        :max="99"
        size="small"
        theme="column"
        :aria-label="group.keys.join(',')"
        @change="editFont(group.keys, $event)"
      />
    </div>
    <h4>行高</h4>
    <AssetImage class="official-diagram" asset-id="studio.font-line-height" :src="lineHeightImg" alt="行高示意" />
    <t-radio-group :value="lineType" @change="switchLine">
      <t-radio-button value="plus">固定行高</t-radio-button>
      <t-radio-button value="time">递增倍数</t-radio-button>
    </t-radio-group>
    <div v-if="lineType === 'plus'" class="choice-row">
      <t-button
        v-for="step in [2, 4, 8, 12, 16]"
        :key="step"
        size="small"
        :variant="profile.lineHeight?.value === step ? 'base' : 'outline'"
        @click="line('plus', step)"
      >
        +{{ step }}
      </t-button>
    </div>
    <t-input-number
      data-testid="studio-line-height"
      :value="lineValue"
      :min="1"
      :max="lineType === 'plus' ? 99 : 5"
      :step="lineType === 'plus' ? 1 : 0.5"
      @change="line(lineType, $event)"
    />
    <div v-for="item in FONT_SIZE_TOKEN_LIST" :key="item.label" class="token-row">
      <code>{{ item.label.replace('--td-font-size-', '') }}</code>
      <span>{{ value(item.label) }} / {{ value(item.label.replace('font-size', 'line-height')) }}</span>
    </div>
    <h4>文字颜色</h4>
    <AssetImage class="official-diagram" asset-id="studio.font-color" :src="fontColorImg" alt="文字颜色示意" />
    <div v-for="item in FONT_COLOR_TOKEN_MAP" :key="item.name" class="token-row">
      <ColorEditor :value="value(item.name)" :label="item.name" alpha @change="setTokens({ [item.name]: $event })" />
      <code>
        {{ item.name.replace('--td-', '') }}
        <small>{{ value(item.name) }}</small>
      </code>
    </div>
    <details>
      <summary>NDS 扩展 · 字体族</summary>
      <t-select
        data-testid="studio-font-family"
        :popup-props="{ attach }"
        :value="profile.fontFamily"
        :options="fontFamilies"
        @change="change({ fontFamily: $event as AdminThemeProfile['fontFamily'] })"
      />
    </details>
  </section>
</template>
<script setup lang="ts">
import AssetImage from './AssetImage.vue';
import { computed, ref } from 'vue';
import {
  FONT_SIZE_OPTIONS,
  FONT_SIZE_STEPS,
  FONT_SIZE_TOKEN_LIST,
  FONT_COLOR_TOKEN_MAP
} from '@nds/theme-core/official';
import { editFontSize, editLineHeight } from '@nds/theme-core';
import type { AdminThemeProfile } from '@nds/theme-core';
import { useStudio } from './use-studio';
import PresetSelector from './PresetSelector.vue';
import ColorEditor from './ColorEditor.vue';
import fontColorImg from './font-color.svg';
import lineHeightImg from './line-height.svg';
const { profile, tokens, value, change, setTokens, attach } = useStudio();
const display = ref('step');
const fontFamilies = [
  { label: '预设字体', value: 'preset' },
  { label: '无衬线', value: 'sans' },
  { label: '衬线', value: 'serif' },
  { label: '等宽', value: 'mono' }
];
const fontPreset = computed(() =>
  Number(Object.keys(FONT_SIZE_STEPS).find(k => FONT_SIZE_STEPS[Number(k)]!.every(s => value(s.name) === s.value)) ?? 6)
);
const fontGroups = computed(() => {
  const groups: { keys: string[]; size: number }[] = [];
  for (const row of FONT_SIZE_TOKEN_LIST) {
    const size = parseFloat(value(row.label));
    const existing = display.value === 'step' ? groups.find(g => g.size === size) : undefined;
    if (existing) existing.keys.push(row.label);
    else groups.push({ keys: [row.label], size });
  }
  return display.value === 'step' ? groups.sort((a, b) => a.size - b.size) : groups;
});
function chooseFont(v: unknown) {
  const list = FONT_SIZE_STEPS[Number(v)];
  if (list)
    change(editFontSize(profile.value, tokens.value, Object.fromEntries(list.map(item => [item.name, item.value]))));
}
function editFont(keys: string[], v: unknown) {
  if (typeof v === 'number' && v >= 1 && v <= 99)
    change(editFontSize(profile.value, tokens.value, Object.fromEntries(keys.map(key => [key, v + 'px']))));
}
const lineType = computed(() => profile.value.lineHeight?.type ?? 'plus');
const lineValue = computed(() => profile.value.lineHeight?.value ?? 8);
function line(type: 'plus' | 'time', v: unknown) {
  if (typeof v === 'number') change(editLineHeight(profile.value, tokens.value, type, v));
}
function switchLine(v: unknown) {
  line(v === 'time' ? 'time' : 'plus', v === 'time' ? 1.5 : 8);
}
</script>
<style scoped>
.official-diagram {
  width: 100%;
  max-height: 100px;
  object-fit: contain;
}
.font-sample {
  min-width: 35px;
  overflow: hidden;
  line-height: 1.2;
}
.token-row > :last-child {
  max-width: 94px;
}
.token-row code {
  font-size: 11px;
}
small {
  display: block;
  overflow-wrap: anywhere;
}
</style>
