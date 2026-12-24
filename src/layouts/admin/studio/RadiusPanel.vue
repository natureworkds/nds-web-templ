<template>
  <section class="studio-panel">
    <h4>圆角</h4>
    <PresetSelector
      test-id="studio-radius-preset"
      :value="step"
      :options="RADIUS_OPTIONS"
      left="□"
      right="◯"
      @change="select"
    />
    <div v-for="item in RADIUS_TOKEN_LIST" :key="item.token" class="token-row">
      <div class="radius-example" :style="{ borderRadius: value(item.token) }" />
      <div>
        <code>{{ item.token.replace('--td-', '') }}</code>
        <small>{{ item.desc }}</small>
      </div>
      <span v-if="item.token === '--td-radius-circle'">50%</span>
      <t-input-number
        v-else
        :data-testid="item.token.replace('--td-', 'studio-')"
        :value="parseFloat(value(item.token))"
        :min="0"
        :max="99"
        size="small"
        theme="column"
        :aria-label="item.token"
        @change="edit(item.token, $event)"
      />
    </div>
  </section>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import { RADIUS_TOKEN_LIST, RADIUS_OPTIONS, RADIUS_STEP_ARRAY } from '../../../theme/official/radius-map';
import { useStudio } from './use-studio';
import PresetSelector from './PresetSelector.vue';
const { value, setTokens } = useStudio();
const fmt = (v: string | number) => (typeof v === 'number' ? v + 'px' : v);
const step = computed(() => {
  const index = RADIUS_STEP_ARRAY.findIndex(row => row.every((v, i) => fmt(v) === value(RADIUS_TOKEN_LIST[i]!.token)));
  return index < 0 ? 6 : index + 1;
});
function select(v: unknown) {
  const row = RADIUS_STEP_ARRAY[Number(v) - 1];
  if (row)
    setTokens(Object.fromEntries(row.slice(0, 5).map((val, i) => [RADIUS_TOKEN_LIST[i]!.token, fmt(val)])), {
      radius: null
    });
}
function edit(key: string, v: unknown) {
  if (typeof v === 'number') setTokens({ [key]: fmt(v) }, { radius: null });
}
</script>
<style scoped>
.radius-example {
  width: 40px;
  height: 40px;
  background: var(--td-brand-color-light);
  border: 1px solid var(--td-brand-color);
  flex: none;
}
small {
  display: block;
  font-size: 10px;
  color: var(--td-text-color-secondary);
}
.token-row > :last-child {
  max-width: 80px;
}
</style>
