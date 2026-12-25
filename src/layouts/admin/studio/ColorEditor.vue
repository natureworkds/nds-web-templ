<template>
  <t-popup v-model:visible="visible" trigger="click" placement="left" :attach="attach" destroy-on-close>
    <button
      type="button"
      class="studio-color-button"
      :aria-label="label"
      :style="{ background: value }"
      :title="value"
    />
    <template #content>
      <div
        :inert="!visible"
        data-testid="studio-color-popup"
        :data-color-label="label"
        @keydown.esc.stop="visible = false"
      >
        <TColorPickerPanel
          :value="value"
          :format="alpha ? 'RGBA' : 'HEX'"
          :enable-alpha="alpha"
          :color-modes="['monochrome']"
          :show-primary-color-preview="false"
          :select-input-props="{ popupProps: { attach } }"
          @change="emit('change', $event)"
        />
        <label class="color-entry">
          色值
          <input
            :value="value"
            :aria-label="label + ' 色值'"
            data-testid="studio-color-value"
            @change="inputColor($event)"
          />
        </label>
        <t-button size="small" variant="text" @click="copy">{{ copyStatus || '复制 ' + value }}</t-button>
        <t-button size="small" theme="primary" data-testid="studio-color-close" @click="visible = false">完成</t-button>
      </div>
    </template>
  </t-popup>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import { ColorPickerPanel as TColorPickerPanel } from 'tdesign-vue-next';
import { useStudio } from './use-studio';
const props = defineProps<{ value: string; label: string; alpha?: boolean }>();
const emit = defineEmits<{ change: [value: string] }>();
const { attach } = useStudio();
const visible = ref(false);
const copyStatus = ref('');
function inputColor(event: Event) {
  emit('change', (event.target as HTMLInputElement).value);
}
async function copy() {
  try {
    await navigator.clipboard.writeText(props.value);
    copyStatus.value = '已复制';
  } catch {
    copyStatus.value = '剪贴板不可用';
  }
}
</script>
<style scoped>
.color-entry {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 6px 0;
}
.color-entry input {
  width: 160px;
  border: 1px solid var(--td-component-border);
  background: var(--td-bg-color-container);
  color: inherit;
  padding: 4px;
}
.studio-color-button {
  width: 32px;
  height: 32px;
  border: 1px solid var(--td-component-stroke);
  border-radius: 6px;
  cursor: pointer;
  flex: none;
}
</style>
