<template>
  <header
    class="nds-admin-header"
    :class="state.isHeaderFixed ? 'nds-admin-header-fixed' : ''"
    :data-testid="headerScope === 'full-width' ? 'admin-header-full' : 'admin-header-content'"
  >
    <div class="nds-admin-header-main" :class="alignSearch ? 'nds-admin-header-main-wide' : ''">
      <div
        v-if="headerScope === 'full-width'"
        class="nds-admin-header-brand"
        :style="alignSearch ? { minWidth: `calc(${state.layoutExt.subSiderWidth}px - 1rem)` } : undefined"
        data-testid="host-brand"
        @click="ctx.navigation.navigate({ type: 'route', path: ctx.navigation.homePath })"
      >
        <BrandMark :mode="state.resolvedMode" />
      </div>

      <div v-if="showTopNav" class="nds-admin-top-nav" data-testid="admin-top-nav">
        <t-head-menu
          :theme="state.resolvedMode"
          :value="topNavMode === 'full' ? activeLeafKey : activeRootKey"
          expand-type="popup"
          @change="onTopMenuChange"
        >
          <AdminMenuItems :items="topItems" top />
        </t-head-menu>
      </div>

      <div v-else class="admin-search nds-admin-search">
        <t-select
          v-model="searchKeyword"
          :options="searchOptions"
          filterable
          clearable
          placeholder="请输入搜索内容"
          data-testid="header-search-input"
          @change="onSearchSelect"
        >
          <template #prefixIcon><SearchIcon size="var(--nds-admin-chrome-icon-size)" /></template>
        </t-select>
      </div>
    </div>

    <!-- Official 32x32 icon-only right toolbar + far-right NDS ScreenShell & AI Assistant icon buttons -->
    <div class="nds-admin-header-actions" data-testid="admin-header-actions">
      <t-tooltip v-if="ctx.chrome.commands.messages" :content="ctx.chrome.commands.messages.tooltip">
        <t-badge :count="ctx.chrome.commands.messages.count" size="small" :offset="[4, 4]">
          <t-button
            variant="text"
            shape="square"
            class="nds-admin-icon-button"
            aria-label="消息通知"
            @click="ctx.chrome.commands.messages?.run()"
          >
            <template #icon>
              <MailIcon size="var(--nds-admin-chrome-icon-size)" />
            </template>
          </t-button>
        </t-badge>
      </t-tooltip>

      <t-tooltip v-if="ctx.chrome.commands.repository" :content="ctx.chrome.commands.repository.tooltip">
        <t-button
          variant="text"
          shape="square"
          class="nds-admin-icon-button"
          aria-label="代码仓库"
          @click="ctx.chrome.commands.repository?.run()"
        >
          <template #icon>
            <LogoGithubIcon size="var(--nds-admin-chrome-icon-size)" />
          </template>
        </t-button>
      </t-tooltip>

      <t-tooltip v-if="ctx.chrome.commands.help" :content="ctx.chrome.commands.help.tooltip">
        <t-button
          variant="text"
          shape="square"
          class="nds-admin-icon-button"
          aria-label="帮助文档"
          @click="ctx.chrome.commands.help?.run()"
        >
          <template #icon>
            <HelpCircleIcon size="var(--nds-admin-chrome-icon-size)" />
          </template>
        </t-button>
      </t-tooltip>

      <t-tooltip v-if="ctx.chrome.commands.language" :content="ctx.chrome.commands.language.tooltip">
        <t-button
          variant="text"
          shape="square"
          class="nds-admin-icon-button"
          aria-label="切换语言"
          @click="ctx.chrome.commands.language?.run()"
        >
          <template #icon>
            <TranslateIcon size="var(--nds-admin-chrome-icon-size)" />
          </template>
        </t-button>
      </t-tooltip>

      <t-dropdown :options="[...ctx.chrome.user.options]" trigger="click" @click="onUserMenuClick">
        <t-button variant="text" class="nds-admin-user-button" data-testid="header-user-btn">
          <template #icon>
            <UserCircleIcon size="var(--nds-admin-chrome-icon-size)" />
          </template>
          <span class="nds-admin-user-name">{{ ctx.chrome.user.name }}</span>
          <template #suffix>
            <ChevronDownIcon size="var(--nds-admin-chrome-icon-size)" />
          </template>
        </t-button>
      </t-dropdown>

      <t-tooltip v-if="state.settingsEnabled!==false" content="页面配置">
        <t-button
          variant="text"
          shape="square"
          class="nds-admin-icon-button"
          aria-label="页面配置"
          data-testid="open-settings-btn"
          @click="ctx.actions.setSettingDrawerVisible(true)"
        >
          <template #icon>
            <SettingIcon size="var(--nds-admin-chrome-icon-size)" />
          </template>
        </t-button>
      </t-tooltip>

      <span class="nds-admin-toolbar-divider" aria-hidden="true" />

      <t-tooltip v-if="ctx.chrome.commands.screen" :content="ctx.chrome.commands.screen.tooltip">
        <t-button
          variant="text"
          shape="square"
          class="nds-admin-icon-button"
          aria-label="大屏壳"
          data-testid="goto-screen-btn"
          @click="ctx.chrome.commands.screen?.run()"
        >
          <template #icon>
            <FullscreenIcon size="var(--nds-admin-chrome-icon-size)" />
          </template>
        </t-button>
      </t-tooltip>

      <t-tooltip v-if="ctx.chrome.commands.assistant" :content="ctx.chrome.commands.assistant.tooltip">
        <t-button
          variant="text"
          shape="square"
          class="nds-admin-icon-button"
          aria-label="AI 助手"
          data-testid="open-copilot-btn"
          @click="ctx.chrome.commands.assistant?.run()"
        >
          <template #icon>
            <ChatBubbleSmileIcon size="var(--nds-admin-chrome-icon-size)" />
          </template>
        </t-button>
      </t-tooltip>
    </div>
  </header>
</template>

<script setup lang="ts">
import {
  ChatBubbleSmileIcon,
  ChevronDownIcon,
  FullscreenIcon,
  HelpCircleIcon,
  LogoGithubIcon,
  MailIcon,
  SearchIcon,
  SettingIcon,
  TranslateIcon,
  UserCircleIcon
} from 'tdesign-icons-vue-next';
import BrandMark from './BrandMark.vue';
import AdminMenuItems from './AdminMenuItems.vue';
import { computed, ref } from 'vue';
import { menuEntries, type NavViewItem } from '@nds/shell/navigation';
import { useAdminShell } from './context';

const props = defineProps<{
  headerScope: 'full-width' | 'content-only';
  topItems: readonly NavViewItem[];
  searchItems: readonly NavViewItem[];
  activeRootKey: string;
  activeLeafKey: string;
  topNavMode: 'none' | 'full' | 'first-level';
  hasTopNav: boolean;
}>();

const ctx = useAdminShell();
const state = computed(() => ctx.state);
const showTopNav = computed(() => props.hasTopNav && props.topItems.length > 0);
const alignSearch = computed(() =>
  state.value.layout === 'mix' && props.headerScope === 'full-width' &&
  !showTopNav.value && !state.value.resolvedSidebarCompact
);
const searchKeyword = ref('');
const searchEntries = computed(() => menuEntries(props.searchItems));
const searchOptions = computed(() => searchEntries.value.map(item => ({
  label: [...item.parents.map(parent => parent.label), item.label].join(' / ') +
    (item.target.type === 'external' ? (item.target.open === 'new-tab' ? '（新窗口）' : '（外部链接）') : ''), value: item.key
})));
function onSearchSelect(value: unknown) {
  const item = searchEntries.value.find(entry => entry.key === value);
  if (item) { void ctx.navigation.navigate(item.target); searchKeyword.value = ''; }
}
const topTargets = computed(() => new Map(menuEntries(props.topItems).map(item => [item.key, item.target])));
function onTopMenuChange(value: string | number) {
  const target = topTargets.value.get(String(value));
  if (target) void ctx.navigation.navigate(target);
}
function onUserMenuClick(data: { value?: unknown }) { ctx.chrome.user.select(String(data.value ?? '')); }
</script>

<style scoped lang="less">
@media (max-width: 767px) {
  .admin-search {
    display: none;
  }
}
</style>
