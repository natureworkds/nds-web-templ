<template>
  <aside class="theme-studio" data-testid="theme-studio" aria-label="中后台主题设计" :style="editorTokens">
    <div class="studio-title" :style="{ background: value('--td-brand-color') }">
      <div>
        <strong>{{ profile.presetId === 'tencent-cloud' ? '腾讯云' : 'TDesign Original' }}</strong>
        <small>{{ profile.presetId === 'tencent-cloud' ? 'Tencent Cloud' : '默认主题' }}</small>
      </div>
      <button class="studio-close" type="button" data-testid="studio-cancel" @click="close">关闭</button>
    </div>
    <div class="studio-work">
      <nav class="studio-tabs" role="tablist" aria-label="主题参数">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          role="tab"
          :aria-selected="category === tab.key"
          :data-testid="'studio-tab-' + tab.key"
          @click="category = tab.key"
        >
          <AssetImage :asset-id="'studio.' + tab.key" :src="tab.icon" alt="" />
          {{ tab.label }}
        </button>
      </nav>
      <div class="studio-content">
        <component :is="activePanel" />
      </div>
    </div>
    <footer class="studio-footer" data-testid="studio-footer" :style="tokens">
      <div class="studio-actions studio-actions-main">
        <t-button
          variant="outline"
          data-testid="studio-undo"
          :disabled="!editor.adminTheme.history.length"
          @click="editor.adminTheme.undo()"
        >
          撤销
        </t-button>
        <t-button class="studio-save" theme="primary" data-testid="studio-save" :loading="editor.savingTheme" :disabled="editor.savingTheme" @click="save">保存</t-button>
      </div>
      <small data-testid="studio-dirty-status" :data-dirty="editor.adminTheme.dirty" aria-live="polite">
        {{ editor.adminTheme.dirty ? '有未保存的修改；关闭或切号取消草稿。' : '已与保存配置一致，调整后实时预览。' }}
      </small>
      <p v-if="editor.persistenceCoordination === 'single-tab'" role="status">当前环境仅支持单标签保存，请勿同时编辑主题。</p>
      <p v-if="feedback" role="status">{{ feedback }}</p>
    </footer>
  </aside>
</template>
<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue';
import { defaultAdminTheme } from '@nds/theme-core';
import { compileAdminTokens } from '@nds/theme-core';
import { useStudio } from './studio/use-studio';
import AssetImage from './studio/AssetImage.vue';
import { THEME_STUDIO_WIDTH } from './studio/geometry';
import ColorPanel from './studio/ColorPanel.vue';
import FontPanel from './studio/FontPanel.vue';
import RadiusPanel from './studio/RadiusPanel.vue';
import ShadowPanel from './studio/ShadowPanel.vue';
import SizePanel from './studio/SizePanel.vue';
import colorIcon from './studio/color.svg';
import fontIcon from './studio/font.svg';
import radiusIcon from './studio/radius.svg';
import shadowIcon from './studio/boxshadow.svg';
import sizeIcon from './studio/size-tab.svg';

const emit = defineEmits<{ close: [] }>();
const { editor, profile, tokens, value } = useStudio();
editor.adminTheme.begin();
const editorTokens = computed(() => ({
  ...compileAdminTokens(defaultAdminTheme(), editor.resolvedMode),
  '--nds-theme-studio-width': THEME_STUDIO_WIDTH + 'px'
}));
const tabs = [
  { key: 'color', label: '色彩', icon: colorIcon, panel: ColorPanel },
  { key: 'font', label: '字体', icon: fontIcon, panel: FontPanel },
  { key: 'radius', label: '圆角', icon: radiusIcon, panel: RadiusPanel },
  { key: 'shadow', label: '阴影', icon: shadowIcon, panel: ShadowPanel },
  { key: 'size', label: '尺寸', icon: sizeIcon, panel: SizePanel }
];
const category = ref('color');
const activePanel = computed(() => tabs.find(tab => tab.key === category.value)?.panel ?? ColorPanel);
const feedback = ref('');
function close() {
  editor.adminTheme.cancel();
  emit('close');
}
async function save() {
  try {
    await editor.saveAdminTheme();
    emit('close');
  } catch {
    feedback.value = editor.persistenceError.startsWith('其他标签页')
      ? editor.persistenceError
      : editor.persistenceError
        ? '无法写入浏览器存储，草稿仍保留。'
        : '保存已取消，草稿未提交。';
  }
}
let narrow: MediaQueryList | undefined;
function handleNarrow(e: MediaQueryListEvent) {
  if (e.matches) close();
}
onMounted(() => {
  narrow = window.matchMedia('(max-width: 960px)');
  if (narrow.matches) close();
  else narrow.addEventListener('change', handleNarrow);
});
onBeforeUnmount(() => {
  narrow?.removeEventListener('change', handleNarrow);
  editor.adminTheme.cancel();
});
</script>
<style lang="less" src="./theme-studio.less"></style>
