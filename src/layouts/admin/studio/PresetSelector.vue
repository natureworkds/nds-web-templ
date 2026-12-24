<template>
  <div class="preset-selector">
    <div class="preset-range">
      <span>{{ left }}</span>
      <t-slider
        :value="Math.min(value, max)"
        :min="min"
        :max="max"
        :step="1"
        :disabled="value > max"
        :tooltip-props="{ attach }"
        :label="selectedLabel"
        @change="sliderChange"
      />
      <span>{{ right }}</span>
    </div>
    <t-select :data-testid="testId" :value="value" :options="options" :popup-props="{ attach }" @change="change" />
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import { useStudio } from './use-studio';
const props = defineProps<{
  value: number;
  options: { label: string; value: number; disabled?: boolean }[];
  testId: string;
  left: string;
  right: string;
}>();
const emit = defineEmits<{ change: [value: unknown] }>();
const { attach } = useStudio();
const active = computed(() => props.options.filter(o => !o.disabled).map(o => o.value));
const min = computed(() => Math.min(...active.value));
const max = computed(() => Math.max(...active.value));
const selectedLabel = computed(() => props.options.find(o => o.value === props.value)?.label ?? String(props.value));
function change(v: unknown) {
  const next = Array.isArray(v) ? v[0] : v;
  if (next !== props.value) emit('change', next);
}
function sliderChange(v: unknown) {
  // TDesign emits change when its controlled value moves to the last preset.
  // This is a display-only update for the custom state, never a user selection.
  if (props.value > max.value) return;
  change(v);
}
</script>
<style scoped>
.preset-selector {
  display: flex;
  gap: 6px;
  align-items: center;
}
.preset-range {
  display: flex;
  gap: 6px;
  align-items: center;
  min-width: 124px;
  padding: 4px 6px;
  background: var(--td-bg-color-secondarycontainer);
  border-radius: 8px;
}
.preset-range span {
  font-size: 14px;
  min-width: 14px;
  text-align: center;
}
.preset-range > :nth-child(2) {
  width: 76px;
  flex: none;
}
.preset-selector > :last-child {
  min-width: 80px;
}
</style>
