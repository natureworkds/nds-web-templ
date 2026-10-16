<script setup lang="ts">
import { ref } from 'vue';
import { uiLibrary } from 'virtual:ui-adapter';
import type { UiInputHandle } from '@/ui-libs/types';
import { useThemeStore } from '@/stores/modules/theme';
defineOptions({ name: 'UiContract' });
const text = ref('');
const input = ref<UiInputHandle>();
const watermarkVisible = ref(false);
const enabled = ref(false);
const selected = ref('a');
const count = ref(1);
const checked = ref(false);
const color = ref('#0e42d2');
const confirmation = ref('未操作');
const columns = [
  { title: '名称', key: 'name' },
  { title: '编号', key: 'id' }
];
const data = [
  { id: 1, name: 'NDS' },
  { id: 2, name: 'Quasar' }
];
const theme = useThemeStore();
function tableMode(mode: 'grid' | 'none' | 'bottom') {
  Object.assign(theme.table, {
    bordered: mode === 'grid',
    singleLine: mode !== 'grid',
    singleColumn: mode !== 'grid',
    bottomBordered: mode !== 'none'
  });
}
async function confirm() {
  const result = await window.$dialog!.confirm({
    title: '确认操作',
    content: '这是一项 UI 契约验收。',
    positiveText: '确认',
    negativeText: '取消'
  });
  confirmation.value = result ? '已确认' : '已取消';
}
function feedback() {
  window.$message?.success('消息已送达');
  window.$notification?.create({ title: '通知验收', content: '两个适配器使用相同的调用接口。', duration: 2000 });
  window.$loadingBar?.start();
  setTimeout(() => window.$loadingBar?.finish(), 150);
}
</script>
<template>
  <main class="flex flex-col gap-4 p-6" data-testid="ui-contract">
    <h1>UI 契约示例</h1>
    <p data-testid="ui-library">{{ uiLibrary }}</p>
    <NCard>
      <div class="flex flex-wrap gap-4 items-center">
        <NInput
          ref="input"
          v-model:value="text"
          placeholder="契约输入"
          data-testid="contract-input"
          @keydown.esc="input?.blur()"
        >
          <template #prefix>文</template>
        </NInput>
        <NSwitch v-model:value="enabled" data-testid="contract-switch" />
        <div data-testid="contract-number"><NInputNumber v-model:value="count" :min="0" :max="20" /></div>
        <NSelect
          v-model:value="selected"
          :options="[
            { label: '选项 A', value: 'a' },
            { label: '选项 B', value: 'b' }
          ]"
          class="w-140px"
          data-testid="contract-select"
        />
        <NCheckbox v-model:checked="checked">选择状态</NCheckbox>
        <NColorPicker v-model:value="color" :show-alpha="false" />
      </div>
      <p data-testid="contract-state">{{ text }}|{{ enabled }}|{{ count }}|{{ selected }}|{{ checked }}</p>
      <div class="flex gap-4">
        <NButton @click="input?.focus()">聚焦输入</NButton>
        <NButton @click="watermarkVisible = !watermarkVisible">切换水印</NButton>
        <NButton @click="confirm">打开确认框</NButton>
        <NButton @click="feedback">发送反馈</NButton>
        <NPopconfirm @positive-click="confirmation = '行内已确认'" positive-text="确认" negative-text="取消">
          <template #trigger><NButton>行内确认</NButton></template>
          确认这项操作？
        </NPopconfirm>
        <NPopover>
          <template #trigger><NButton>打开提示</NButton></template>
          插槽内容
        </NPopover>
      </div>
      <p data-testid="contract-confirm">{{ confirmation }}</p>
      <div class="flex gap-3 items-center">
        <NTag>标签</NTag>
        <NBadge :value="3" />
        <NAvatar>N</NAvatar>
        <NEllipsis style="max-width: 150px">可折叠的长文本示例</NEllipsis>
      </div>
      <NDivider>数据</NDivider>
      <div class="flex gap-4">
        <NButton @click="tableMode('grid')">表格网格</NButton>
        <NButton @click="tableMode('none')">表格无分隔线</NButton>
        <NButton @click="tableMode('bottom')">表格底边线</NButton>
      </div>
      <DataTable :data="data" :columns="columns" :row-key="(row: { id: number }) => row.id" />
    </NCard>
    <NWatermark
      v-if="watermarkVisible"
      content="NDS 验收"
      fullscreen
      cross
      :x-offset="12"
      :y-offset="60"
      :line-height="20"
    />
  </main>
</template>
