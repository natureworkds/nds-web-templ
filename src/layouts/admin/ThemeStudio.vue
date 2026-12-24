<template>
  <aside class="theme-studio" data-testid="theme-studio" aria-label="中后台主题设计">
    <header>
      <div>
        <strong>主题设计</strong>
        <small>仅对中后台实时预览</small>
      </div>
      <t-button variant="text" data-testid="studio-cancel" @click="close">关闭</t-button>
    </header>
    <div class="studio-presets">
      <t-button
        v-for="preset in presets"
        :key="preset.id"
        size="small"
        :theme="profile.presetId === preset.id ? 'primary' : 'default'"
        :data-testid="'studio-preset-' + preset.id"
        @click="change(presetAdminTheme(preset.id))"
      >
        {{ preset.label }}
      </t-button>
    </div>
    <div class="studio-tabs" role="tablist">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        role="tab"
        type="button"
        :aria-selected="category === tab.key"
        :data-testid="'studio-tab-' + tab.key"
        @click="category = tab.key"
      >
        {{ tab.label }}
      </button>
    </div>
    <div class="studio-content">
      <section v-if="category === 'color'">
        <label>
          主题色
          <input
            type="color"
            :value="profile.brandInput"
            data-testid="studio-brand"
            @input="setColor('brandInput', $event)"
          />
        </label>
        <div class="studio-muted">{{ profile.brandInput }}</div>
        <t-radio-group
          :value="profile.brandStrategy"
          @change="value => change({ brandStrategy: value === 'retain-input' ? 'retain-input' : 'recommended' })"
        >
          <t-radio-button value="retain-input">保留输入</t-radio-button>
          <t-radio-button value="recommended">智能推荐</t-radio-button>
        </t-radio-group>
        <div class="studio-palette" aria-label="10 阶主题色板">
          <span v-for="(color, i) in palette" :key="i" :style="{ backgroundColor: color }" :title="color" />
        </div>
        <div class="studio-aliases">
          <div v-for="item in semanticColors" :key="item.key">
            <span :style="{ backgroundColor: item.value }" />
            <code>
              {{ item.key }}
              <small>{{ item.value }}</small>
            </code>
          </div>
        </div>
        <label>
          中性色关联主题色
          <t-switch
            :value="profile.neutralLinked"
            data-testid="studio-neutral"
            @change="value => change({ neutralLinked: Boolean(value) })"
          />
        </label>
        <label v-for="item in functions" :key="item.key">
          {{ item.label }}
          <input
            type="color"
            :value="functionalColor(item.key, item.default)"
            :data-testid="'studio-' + item.key"
            @input="setColor(item.key, $event)"
          />
          <t-button size="small" variant="text" @click="change({ [item.key]: null })">重置</t-button>
        </label>
      </section>
      <section v-if="category === 'font'">
        <label>
          字体
          <select :value="profile.fontFamily" data-testid="studio-font-family" @change="setFont">
            <option value="preset">预设字体</option>
            <option value="sans">无衬线</option>
            <option value="serif">衬线</option>
            <option value="mono">等宽</option>
          </select>
        </label>
        <label>
          字号偏移（px）
          <input
            type="range"
            min="-2"
            max="4"
            step="1"
            :value="profile.fontDelta"
            data-testid="studio-font"
            @input="setNumber('fontDelta', $event)"
          />
          {{ profile.fontDelta }}
        </label>
        <p class="font-preview">TDesign 主题字体 · NDS 12345</p>
      </section>
      <section v-if="category === 'radius'">
        <label>
          中等圆角（px）
          <input
            type="range"
            min="0"
            max="12"
            step="1"
            :value="radius"
            data-testid="studio-radius"
            @input="setNumber('radius', $event)"
          />
          {{ radius }}
        </label>
        <t-button variant="outline" @click="change({ radius: null })">恢复预设</t-button>
        <div class="radius-preview">圆角预览</div>
      </section>
      <section v-if="category === 'shadow'">
        <label>
          阴影强度
          <select :value="profile.shadow" data-testid="studio-shadow" @change="setShadow">
            <option value="preset">预设</option>
            <option value="none">无阴影</option>
            <option value="soft">柔和</option>
            <option value="strong">明显</option>
          </select>
        </label>
        <div class="shadow-preview">阴影预览</div>
      </section>
      <section v-if="category === 'size'">
        <label>
          组件尺寸（%）
          <input
            type="range"
            min="80"
            max="125"
            step="1"
            :value="profile.density"
            data-testid="studio-density"
            @input="setNumber('density', $event)"
          />
          {{ profile.density }}%
        </label>
        <t-space>
          <t-button size="small">小</t-button>
          <t-button>中</t-button>
          <t-button size="large">大</t-button>
        </t-space>
        <t-input placeholder="输入框预览" />
      </section>
      <p class="studio-muted">修改即时预览，保存后才成为当前用户配置。进入大屏或关闭将取消未保存修改。</p>
    </div>
    <footer>
      <t-space break-line>
        <t-button
          size="small"
          variant="outline"
          :disabled="!layout.adminTheme.history.length"
          data-testid="studio-undo"
          @click="layout.adminTheme.undo()"
        >
          撤销
        </t-button>
        <t-button size="small" variant="outline" data-testid="studio-reset" @click="change(defaultAdminTheme())">
          恢复默认
        </t-button>
        <t-button
          size="small"
          variant="outline"
          data-testid="studio-export-css"
          @click="download('admin.theme.css', exportAdminThemeCss(profile), 'text/css')"
        >
          导出 CSS
        </t-button>
        <t-button
          size="small"
          variant="outline"
          data-testid="studio-export-json"
          @click="download('theme-profile.json', JSON.stringify(profile, null, 2), 'application/json')"
        >
          导出 JSON
        </t-button>
        <label class="studio-import">
          导入 JSON
          <input type="file" accept=".json,application/json" data-testid="studio-import" @change="importProfile" />
        </label>
        <t-button size="small" theme="primary" data-testid="studio-save" @click="save">保存</t-button>
      </t-space>
      <p v-if="feedback" role="status">{{ feedback }}</p>
    </footer>
  </aside>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { useLayoutStore } from '../../stores/layout';
import {
  defaultAdminTheme,
  parseAdminThemeJson,
  presetAdminTheme,
  type AdminThemeProfile
} from '../../theme/admin-profile';
import { compileAdminTokens, exportAdminThemeCss, resolveToken } from '../../theme/admin-compiler';

const emit = defineEmits<{ close: [] }>();
const layout = useLayoutStore();
layout.adminTheme.begin();
const profile = computed(() => layout.adminTheme.effective);
const category = ref('color');
const feedback = ref('');
let disposed = false;
const presets = [
  { id: 'tdesign-default', label: 'TDesign 默认' },
  { id: 'tencent-cloud', label: '腾讯云' }
] as const;
const tabs = [
  { key: 'color', label: '色彩' },
  { key: 'font', label: '字体' },
  { key: 'radius', label: '圆角' },
  { key: 'shadow', label: '阴影' },
  { key: 'size', label: '尺寸' }
];
const functions = [
  { key: 'success', label: '成功色', default: '#2BA471' },
  { key: 'warning', label: '警告色', default: '#E37318' },
  { key: 'error', label: '错误色', default: '#D54941' }
] as const;
const tokens = computed(() => compileAdminTokens(profile.value, layout.resolvedMode));
const palette = computed(() =>
  Array.from({ length: 10 }, (_, i) => resolveToken(tokens.value, '--td-brand-color-' + (i + 1)))
);
const radius = computed(() => profile.value.radius ?? (profile.value.presetId === 'tencent-cloud' ? 0 : 6));
const semanticColors = computed(() =>
  ['light', 'focus', 'disabled', 'hover', '', 'active'].map(suffix => {
    const key = 'brand-color' + (suffix ? '-' + suffix : '');
    return { key, value: resolveToken(tokens.value, '--td-' + key) };
  })
);
function functionalColor(key: 'success' | 'warning' | 'error', fallback: string) {
  const value = profile.value[key] ?? resolveToken(tokens.value, '--td-' + key + '-color');
  return value && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}
function change(patch: Partial<AdminThemeProfile>) {
  layout.adminTheme.change(patch);
  feedback.value = '';
}
function valueOf(event: Event) {
  return (event.target as HTMLInputElement).value;
}
function setColor(key: 'brandInput' | 'success' | 'warning' | 'error', event: Event) {
  change({ [key]: valueOf(event) });
}
function setNumber(key: 'fontDelta' | 'radius' | 'density', event: Event) {
  change({ [key]: Number(valueOf(event)) });
}
function setFont(event: Event) {
  change({ fontFamily: valueOf(event) as AdminThemeProfile['fontFamily'] });
}
function setShadow(event: Event) {
  change({ shadow: valueOf(event) as AdminThemeProfile['shadow'] });
}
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
function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function importProfile(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  const userId = layout.activeUserId;
  if (!file) return;
  try {
    if (file.size > 8192) throw new Error('size');
    const imported = parseAdminThemeJson(await file.text());
    if (disposed || layout.activeShell !== 'admin' || userId !== layout.activeUserId) return;
    change(imported);
    feedback.value = '已载入草稿，请预览后保存。';
  } catch {
    feedback.value = '配置不合法：仅支持本工具导出的 v1 JSON。';
  }
  target.value = '';
}
onBeforeUnmount(() => {
  disposed = true;
  layout.adminTheme.cancel();
});
</script>

<style scoped lang="less" src="./theme-studio.less"></style>
