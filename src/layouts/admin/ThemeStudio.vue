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
          <img :src="tab.icon" alt="" />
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
          :disabled="!layout.adminTheme.history.length"
          @click="layout.adminTheme.undo()"
        >
          撤销
        </t-button>
        <t-popconfirm content="恢复默认主题并清除当前自定义参数？" @confirm="change(defaultAdminTheme())">
          <t-button variant="outline" data-testid="studio-reset">恢复默认</t-button>
        </t-popconfirm>
        <t-button class="studio-save" theme="primary" data-testid="studio-save" @click="save">保存</t-button>
      </div>
      <div class="studio-actions studio-actions-export">
        <t-button
          variant="outline"
          data-testid="studio-export-official-css"
          @click="download('theme.css', exportOfficialThemeCss(profile), 'text/css')"
        >
          官方 CSS
        </t-button>
        <t-button
          variant="outline"
          data-testid="studio-export-css"
          @click="download('admin.theme.css', exportAdminThemeCss(profile), 'text/css')"
        >
          NDS CSS
        </t-button>
        <t-button
          variant="outline"
          data-testid="studio-export-json"
          @click="download('theme-profile.json', JSON.stringify(profile, null, 2), 'application/json')"
        >
          导出 JSON
        </t-button>
        <t-button variant="outline" data-testid="studio-import-trigger" @click="importInput?.click()">
          导入 JSON
        </t-button>
        <input
          ref="importInput"
          type="file"
          accept=".json,application/json"
          data-testid="studio-import"
          hidden
          @change="importProfile"
        />
      </div>
      <small>仅中后台预览，保存后生效；退出或切号取消草稿。</small>
      <p v-if="feedback" role="status">{{ feedback }}</p>
    </footer>
  </aside>
</template>
<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue';
import { defaultAdminTheme, parseAdminThemeJson, ADMIN_THEME_JSON_LIMIT } from '../../theme/admin-profile';
import { compileAdminTokens, exportAdminThemeCss, exportOfficialThemeCss } from '../../theme/admin-compiler';
import { useStudio } from './studio/use-studio';
import { download } from './studio/download';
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
const { layout, profile, tokens, value, change } = useStudio();
layout.adminTheme.begin();
const editorTokens = computed(() => compileAdminTokens(defaultAdminTheme(), layout.resolvedMode));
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
const importInput = ref<HTMLInputElement>();
let disposed = false;
function close() {
  layout.adminTheme.cancel();
  emit('close');
}
function save() {
  try {
    layout.saveAdminTheme();
    emit('close');
  } catch {
    feedback.value = '无法写入浏览器存储，草稿仍保留。';
  }
}
async function importProfile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  const user = layout.activeUserId;
  if (!file) return;
  try {
    if (file.size > ADMIN_THEME_JSON_LIMIT) throw new Error('size');
    const profile = parseAdminThemeJson(await file.text());
    if (disposed || layout.activeShell !== 'admin' || user !== layout.activeUserId) return;
    change(profile);
    feedback.value = '已载入草稿，请预览后保存。';
  } catch {
    feedback.value = '配置不合法：仅支持本工具导出的 v1/v2 JSON。';
  }
  input.value = '';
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
  disposed = true;
  layout.adminTheme.cancel();
});
</script>
<style lang="less" src="./theme-studio.less"></style>
