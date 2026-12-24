<template>
  <t-popup v-model:visible="visible" trigger="click" placement="left" :attach="attach" destroy-on-close>
    <button type="button" class="size-token-label" :aria-label="'调节 ' + label">
      <code>{{ label }}</code>
      <small v-if="alias">{{ alias }}</small>
    </button>
    <template #content>
      <div class="size-adjust-popup" @keydown.esc.stop="visible = false">
        <strong>{{ label }} · {{ current }}px</strong>
        <t-slider
          :value="current"
          :min="0"
          :max="Math.max(100, current)"
          :step="1"
          :tooltip-props="{ attach }"
          @change="change"
        />
        <small v-if="alias">同一基础 Token 的其他语义尺寸同步变化。</small>
        <t-button size="small" data-testid="studio-size-close" @click="visible = false">完成</t-button>
      </div>
    </template>
  </t-popup>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import { useStudio } from './use-studio';
defineProps<{ label: string; alias?: string; current: number }>();
const emit = defineEmits<{ change: [value: number] }>();
const { attach } = useStudio();
const visible = ref(false);
function change(value: number | number[]) {
  const v = Array.isArray(value) ? value[0] : value;
  if (v !== undefined) emit('change', v);
}
</script>
<style scoped>
.size-token-label {
  border: 0;
  background: transparent;
  text-align: left;
  color: inherit;
  cursor: pointer;
  padding: 2px;
}
.size-token-label small {
  display: block;
  font-size: 10px;
  color: var(--td-text-color-secondary);
}
.size-adjust-popup {
  padding: 12px;
  width: 200px;
}
.size-adjust-popup small {
  display: block;
  font-size: 11px;
  color: var(--td-text-color-secondary);
}
</style>
