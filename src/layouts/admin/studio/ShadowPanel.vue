<template>
  <section class="studio-panel">
    <h4>阴影</h4>
    <PresetSelector
      test-id="studio-shadow-preset"
      :value="step"
      :options="ShadowSelect"
      left="◻"
      right="▣"
      @change="select"
    />
    <div v-for="row in ShadowTypeDetail" :key="row.key" class="shadow-card">
      <div class="shadow-example" :style="{ boxShadow: value('--' + row.key) }">{{ row.label }}</div>
      <p>{{ row.tips }}</p>
      <details>
        <summary>编辑阴影层（{{ layers(row).length }}）</summary>
        <div v-for="(layer, i) in layers(row)" :key="i" class="shadow-layer">
          <div class="token-row">
            <strong>Layer {{ i + 1 }}</strong>
            <t-button size="small" variant="text" @click="remove(row, i)">移除</t-button>
          </div>
          <div class="shadow-axes">
            <label v-for="(axis, j) in axes" :key="axis">
              {{ axis }}
              <t-input-number
                :value="layer.coords[j]"
                :min="j === 2 ? 0 : -100"
                :max="100"
                size="small"
                theme="column"
                :aria-label="row.label + ' ' + axis"
                @change="coord(row, i, j, $event)"
              />
            </label>
          </div>
          <div class="token-row">
            <ColorEditor :value="layer.color" :label="row.label + ' 阴影颜色'" alpha @change="color(row, i, $event)" />
            <code>{{ layer.color }}</code>
          </div>
        </div>
        <t-button size="small" variant="outline" :disabled="layers(row).length >= 12" @click="add(row)">
          添加阴影层
        </t-button>
      </details>
    </div>
  </section>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import {
  ShadowSelect,
  ShadowSelectDetail,
  ShadowTypeDetail,
  type ShadowTypeDetailItem
} from '../../../theme/official/shadow-map';
import { useStudio } from './use-studio';
import PresetSelector from './PresetSelector.vue';
import ColorEditor from './ColorEditor.vue';
const { value, setTokens } = useStudio();
const axes = ['X', 'Y', 'Blur', 'Spread'];
type Layer = { coords: number[]; color: string };
const step = computed(() =>
  Number(
    Object.keys(ShadowSelectDetail).find(
      k => Number(k) < 5 && ShadowSelectDetail[Number(k)]!.every((v, i) => value('--td-shadow-' + (i + 1)) === v)
    ) ?? 5
  )
);
function select(v: unknown) {
  const list = ShadowSelectDetail[Number(v)];
  if (list && Number(v) < 5)
    setTokens(Object.fromEntries(list.map((val, i) => ['--td-shadow-' + (i + 1), val])), { shadow: 'preset' });
}
function layers(row: ShadowTypeDetailItem): Layer[] {
  const text = value('--' + row.key);
  if (!text || text === 'none') return [];
  return text.split(/,(?![^()]*\))/).map(s => {
    const c = s.match(/rgba?\(.+\)|#[a-f\d]{3,8}/i);
    const numbers = s
      .slice(0, c?.index ?? s.length)
      .trim()
      .split(/\s+/)
      .map(v => parseFloat(v));
    return { coords: Array.from({ length: 4 }, (_, i) => numbers[i] || 0), color: c?.[0] ?? 'rgba(0,0,0,0.12)' };
  });
}
function save(row: ShadowTypeDetailItem, list: Layer[]) {
  setTokens(
    {
      ['--' + row.key]: list.length
        ? list.map(v => v.coords.map(n => n + 'px').join(' ') + ' ' + v.color).join(', ')
        : 'none'
    },
    { shadow: 'preset' }
  );
}
function coord(row: ShadowTypeDetailItem, i: number, j: number, v: unknown) {
  const list = layers(row);
  if (typeof v === 'number' && list[i]) {
    list[i]!.coords[j] = v;
    save(row, list);
  }
}
function color(row: ShadowTypeDetailItem, i: number, v: string) {
  const list = layers(row);
  if (list[i]) {
    list[i]!.color = v;
    save(row, list);
  }
}
function add(row: ShadowTypeDetailItem) {
  save(row, [...layers(row), { coords: [0, 2, 4, 0], color: 'rgba(0,0,0,0.12)' }]);
}
function remove(row: ShadowTypeDetailItem, i: number) {
  save(
    row,
    layers(row).filter((_, n) => n !== i)
  );
}
</script>
<style scoped>
.shadow-card {
  padding: 10px 0;
  border-bottom: 1px solid var(--td-component-stroke);
}
.shadow-example {
  margin: 12px 6px;
  padding: 18px;
  background: var(--td-bg-color-container);
  text-align: center;
  border-radius: 6px;
}
.shadow-card p {
  font-size: 12px;
  line-height: 1.5;
}
.shadow-layer {
  padding: 8px;
  background: var(--td-bg-color-secondarycontainer);
  margin: 6px 0;
  border-radius: 6px;
}
.shadow-axes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.shadow-axes label {
  font-size: 11px;
}
summary {
  cursor: pointer;
}
</style>
