<template>
  <header
    class="h-[var(--nds-header-height)] px-4 bg-[var(--td-bg-color-container)] flex items-center justify-between gap-4 shrink-0 z-20"
    :class="layoutStore.isHeaderFixed ? 'sticky top-0' : ''"
    :data-testid="headerScope === 'full-width' ? 'admin-header-full' : 'admin-header-content'"
  >
    <div class="flex items-center min-w-0 flex-1" :class="alignSearch ? 'gap-6' : 'gap-3'">
      <div
        v-if="headerScope === 'full-width'"
        class="flex items-center gap-2 shrink-0 cursor-pointer select-none pr-2"
        :style="alignSearch ? { minWidth: `calc(${layoutStore.layoutExt.subSiderWidth}px - 1rem)` } : undefined"
        data-testid="host-brand"
        @click="router.push({ name: DEFAULT_HOME_ROUTE_NAME })"
      >
        <BrandMark :mode="layoutStore.resolvedMode" />
      </div>

      <div v-if="showTopNav" class="min-w-0 flex-1" data-testid="admin-top-nav">
        <t-head-menu
          :theme="layoutStore.resolvedMode"
          :value="topNavMode === 'full' ? activeLeafKey : activeRootKey"
          expand-type="popup"
          @change="onTopMenuChange"
        >
          <AdminMenuItems :items="topItems" top />
        </t-head-menu>
      </div>

      <div v-else class="w-60 max-w-full admin-search">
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
    <div class="flex items-center gap-1 shrink-0" data-testid="admin-header-actions">
      <t-tooltip content="消息通知（演示）">
        <t-badge count="4" size="small" :offset="[4, 4]">
          <t-button
            variant="text"
            shape="square"
            class="w-8 h-8"
            aria-label="消息通知"
            @click="notifyDemo('消息通知中心：当前 4 条未读演示消息')"
          >
            <template #icon>
              <MailIcon size="var(--nds-admin-chrome-icon-size)" />
            </template>
          </t-button>
        </t-badge>
      </t-tooltip>

      <t-tooltip content="代码仓库（演示）">
        <t-button
          variant="text"
          shape="square"
          class="w-8 h-8"
          aria-label="代码仓库"
          @click="notifyDemo('代码仓库：nds-web-templ v3.0（演示入口）')"
        >
          <template #icon>
            <LogoGithubIcon size="var(--nds-admin-chrome-icon-size)" />
          </template>
        </t-button>
      </t-tooltip>

      <t-tooltip content="帮助文档（演示）">
        <t-button
          variant="text"
          shape="square"
          class="w-8 h-8"
          aria-label="帮助文档"
          @click="notifyDemo('帮助文档：详见仓库 README 与 docs/development/')"
        >
          <template #icon>
            <HelpCircleIcon size="var(--nds-admin-chrome-icon-size)" />
          </template>
        </t-button>
      </t-tooltip>

      <t-tooltip content="切换语言（演示）">
        <t-button
          variant="text"
          shape="square"
          class="w-8 h-8"
          aria-label="切换语言"
          @click="notifyDemo('多语言切换：当前为简体中文（zh-CN）')"
        >
          <template #icon>
            <TranslateIcon size="var(--nds-admin-chrome-icon-size)" />
          </template>
        </t-button>
      </t-tooltip>

      <t-dropdown :options="userMenuOptions" trigger="click" @click="onUserMenuClick">
        <t-button variant="text" class="px-2 h-8 gap-1.5" data-testid="header-user-btn">
          <template #icon>
            <UserCircleIcon size="var(--nds-admin-chrome-icon-size)" />
          </template>
          <span class="text-sm font-normal">{{ displayUserName }}</span>
          <template #suffix>
            <ChevronDownIcon size="var(--nds-admin-chrome-icon-size)" />
          </template>
        </t-button>
      </t-dropdown>

      <t-tooltip content="页面配置">
        <t-button
          variant="text"
          shape="square"
          class="w-8 h-8"
          aria-label="页面配置"
          data-testid="open-settings-btn"
          @click="layoutStore.setSettingDrawerVisible(true)"
        >
          <template #icon>
            <SettingIcon size="var(--nds-admin-chrome-icon-size)" />
          </template>
        </t-button>
      </t-tooltip>

      <span class="w-px h-4 bg-[var(--td-component-stroke)] mx-1" aria-hidden="true" />

      <t-tooltip v-if="supportsScreen" content="大屏壳">
        <t-button
          variant="text"
          shape="square"
          class="w-8 h-8"
          aria-label="大屏壳"
          data-testid="goto-screen-btn"
          @click="router.push({ name: 'screen-command' })"
        >
          <template #icon>
            <FullscreenIcon size="var(--nds-admin-chrome-icon-size)" />
          </template>
        </t-button>
      </t-tooltip>

      <t-tooltip content="AI 助手">
        <t-button
          variant="text"
          shape="square"
          class="w-8 h-8"
          aria-label="AI 助手"
          data-testid="open-copilot-btn"
          @click="openAiAssistant()"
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
import { MessagePlugin } from 'tdesign-vue-next';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { openAiAssistant } from '../../ai/entry';
import { DEFAULT_HOME_ROUTE_NAME } from '../../router/modules/base';
import { useAuthStore } from '../../stores/auth';
import { supportsScreen } from '../../config/product';
import { useLayoutStore } from '../../stores/layout';
import { menuEntries, routeTargetPath, type NavViewItem } from '@nds/shell/navigation';

const props = defineProps<{
  headerScope: 'full-width' | 'content-only';
  topItems: readonly NavViewItem[];
  searchItems: readonly NavViewItem[];
  activeRootKey: string;
  activeLeafKey: string;
  topNavMode: 'none' | 'full' | 'first-level';
  hasTopNav: boolean;
}>();

const router = useRouter();
const layoutStore = useLayoutStore();
const showTopNav = computed(() => props.hasTopNav && props.topItems.length > 0);
// Deduct the header's px-4 inset from the sidebar column, then match main's px-6 gutter.
const alignSearch = computed(
  () =>
    layoutStore.layout === 'mix' &&
    props.headerScope === 'full-width' &&
    !showTopNav.value &&
    !layoutStore.resolvedSidebarCompact
);
const authStore = useAuthStore();
const searchKeyword = ref('');
const searchOptions = computed(() =>
  menuEntries(props.searchItems).flatMap(item => {
    const path = routeTargetPath(item.target);
    return path ? [{ label: [...item.parents.map(parent => parent.label), item.label].join(' / '), value: path }] : [];
  })
);
function onSearchSelect(value: unknown) {
  if (typeof value === 'string' && value) {
    void router.push(value);
    searchKeyword.value = '';
  }
}

const displayUserName = computed(() => authStore.userId || 'Tencent');

const userMenuOptions = [
  { content: '切换为 operator-alice', value: 'switch-alice' },
  { content: '切换为 operator-bob', value: 'switch-bob' },
  { content: '退出登录（guest）', value: 'logout' }
];

function notifyDemo(text: string) {
  void MessagePlugin.info(text);
}

const topPathMap = computed(() => new Map(menuEntries(props.topItems).map(item => [item.key, routeTargetPath(item.target)])));

function onTopMenuChange(value: string | number) {
  const targetPath = topPathMap.value.get(String(value));
  if (targetPath) void router.push(targetPath);
}

function onUserMenuClick(data: { value?: unknown }) {
  const action = String(data.value ?? '');
  if (action === 'switch-alice') {
    authStore.setSession('operator-alice', ['map:read', 'map:admin']);
  } else if (action === 'switch-bob') {
    authStore.setSession('operator-bob', ['map:read']);
  } else if (action === 'logout') {
    authStore.setSession('', []);
  }
}
</script>

<style scoped lang="less">
@media (max-width: 767px) {
  .admin-search {
    display: none;
  }
}
</style>
