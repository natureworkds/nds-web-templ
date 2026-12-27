<template>
  <section class="studio-panel">
    <h4>基础尺寸</h4>
    <div v-for="key in SIZE_TOKENS" :key="key" class="token-row">
      <div class="size-bar" :style="{ width: Math.min(90, parseFloat(value(key))) + 'px' }" />
      <SizeTokenPopup :label="key.replace('--td-', '')" :current="parseFloat(value(key))" @change="edit(key, $event)" />
      <t-input-number
        :data-testid="key.replace('--td-', 'studio-')"
        :value="parseFloat(value(key))"
        :min="0"
        :max="999"
        size="small"
        theme="column"
        :aria-label="key"
        @change="edit(key, $event)"
      />
    </div>
    <details v-for="group in groups" :key="group.label">
      <summary>
        <AssetImage :asset-id="'studio.size.' + group.key" :src="group.icon" :alt="group.label" />
        {{ group.label }}（{{ group.rows.length }}）
      </summary>
      <div v-for="item in group.rows" :key="item.name" class="token-row">
        <SizeTokenPopup
          :label="item.name"
          :alias="base(item.name).replace('--td-', '')"
          :current="parseFloat(value('--td-' + item.name))"
          @change="edit(base(item.name), $event)"
        />
        <t-input-number
          :value="parseFloat(value('--td-' + item.name))"
          :min="0"
          :max="999"
          size="small"
          theme="column"
          :aria-label="item.name"
          @change="edit(base(item.name), $event)"
        />
      </div>
    </details>
  </section>
</template>
<script setup lang="ts">
import AssetImage from './AssetImage.vue';
import {
  SIZE_TOKENS,
  COMP_SIZE_MAP,
  COMP_PADDING_TB_MAP,
  COMP_PADDING_LR_MAP,
  COMP_POPUP_PADDING_MAP,
  COMP_MARGIN_MAP
} from '@nds/theme-core/official';
import { useStudio } from './use-studio';
import SizeTokenPopup from './SizeTokenPopup.vue';
import sizeImg from './size.svg';
import verticalImg from './vertical-padding.svg';
import horizontalImg from './horizontal-padding.svg';
import popupImg from './popup-padding.svg';
import marginImg from './margin.svg';
const { value, describe, setTokens } = useStudio();
const groups = [
  { key: 'width', label: '组件大小', rows: COMP_SIZE_MAP, icon: sizeImg },
  { key: 'vertical-padding', label: '组件上下边距', rows: COMP_PADDING_TB_MAP, icon: verticalImg },
  { key: 'horizontal-padding', label: '组件左右边距', rows: COMP_PADDING_LR_MAP, icon: horizontalImg },
  { key: 'popup-padding', label: '弹出层边距', rows: COMP_POPUP_PADDING_MAP, icon: popupImg },
  { key: 'margin', label: '组件间距', rows: COMP_MARGIN_MAP, icon: marginImg }
];
function base(name: string) {
  const key = '--td-' + name;
  return describe(key).editTarget;
}
function edit(key: string, v: unknown) {
  if (typeof v === 'number') setTokens({ [key]: v + 'px' }, { density: 100 });
}
</script>
<style scoped>
.size-bar {
  height: 12px;
  background: var(--td-brand-color);
  flex: none;
}
.token-row > :last-child {
  max-width: 90px;
}
small {
  display: block;
  color: var(--td-text-color-secondary);
}
summary img {
  width: 54px;
  height: 34px;
  object-fit: contain;
  vertical-align: middle;
  margin-right: 8px;
}
summary {
  cursor: pointer;
  padding: 12px 0;
  border-top: 1px solid var(--td-component-stroke);
}
</style>
