<template>
  <div
    class="sticky z-10 bg-[var(--td-bg-color-container)] border-b border-[var(--td-component-stroke)] px-4 pt-1 shrink-0"
    :style="{ top: layoutStore.showHeader && layoutStore.isHeaderFixed ? 'var(--nds-header-height)' : '0px' }"
    data-testid="admin-tab-bar"
  >
    <t-tabs
      theme="card"
      drag-sort
      :value="route.path"
      @change="navigate"
      @remove="({ value }) => close([String(value)])"
      @drag-sort="sortTabs"
    >
      <t-tab-panel
        v-for="tab in tabs"
        :key="tab.path"
        :value="tab.path"
        :removable="tab.path !== DEFAULT_HOME_PATH"
        :draggable="tab.path !== DEFAULT_HOME_PATH"
      >
        <template #label>
          <t-dropdown
            :options="getTabOptions(tab.path)"
            trigger="context-menu"
            @click="({ value }) => handleMenu(tab.path, String(value))"
          >
            <span :data-testid="`admin-tab-${tab.name || tab.path}`">
              <HomeIcon
                v-if="tab.path === DEFAULT_HOME_PATH"
                aria-label="首页"
                size="var(--nds-admin-chrome-icon-size)"
              />
              <span v-else>{{ tab.title }}</span>
            </span>
          </t-dropdown>
        </template>
      </t-tab-panel>
    </t-tabs>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { HomeIcon } from 'tdesign-icons-vue-next';
import { useRoute, useRouter } from 'vue-router';
import type { PluginHost } from '../../plugins/host/plugin-host';
import { DEFAULT_HOME_PATH } from '../../router/modules/base';
import { useLayoutStore } from '../../stores/layout';

const layoutStore = useLayoutStore();
const route = useRoute();
const router = useRouter();
const host = inject<PluginHost>('nds-plugin-host');
const tabs = computed(() => {
  void host?.activeMap.size;
  return layoutStore.openTabs.filter(tab => tab.path === DEFAULT_HOME_PATH || (tab.name && router.hasRoute(tab.name)));
});
function navigate(value: string | number) {
  const tab = tabs.value.find(item => item.path === String(value));
  if (tab) void router.push(tab.fullPath || tab.path);
}
async function close(paths: string[]) {
  const targets = new Set(paths.filter(path => path !== DEFAULT_HOME_PATH));
  const currentIndex = tabs.value.findIndex(tab => tab.path === route.path);
  const survivors = tabs.value.filter(tab => !targets.has(tab.path));
  if (targets.has(route.path)) {
    const fallback = survivors[Math.min(currentIndex, survivors.length - 1)] || survivors[0];
    if (fallback) {
      await router.push(fallback.fullPath || fallback.path);
      if (targets.has(route.path)) return; // respect navigation guards
    }
  }
  for (const path of targets) layoutStore.closeTab(path);
}
function getTabOptions(path: string) {
  const index = tabs.value.findIndex(tab => tab.path === path);
  return [
    { content: '关闭当前', value: 'current', disabled: path === DEFAULT_HOME_PATH },
    { content: '关闭左侧', value: 'left', disabled: index <= 1 },
    { content: '关闭右侧', value: 'right', disabled: index === tabs.value.length - 1 },
    { content: '关闭其他', value: 'other', disabled: tabs.value.length <= 2 }
  ];
}
function handleMenu(path: string, action: string) {
  const index = tabs.value.findIndex(tab => tab.path === path);
  if (action === 'current') close([path]);
  else if (action === 'left') close(tabs.value.slice(0, index).map(tab => tab.path));
  else if (action === 'right') close(tabs.value.slice(index + 1).map(tab => tab.path));
  else if (action === 'other') close(tabs.value.filter(tab => tab.path !== path).map(tab => tab.path));
}
function sortTabs({ currentIndex, targetIndex }: { currentIndex: number; targetIndex: number }) {
  if (currentIndex < 1 || targetIndex < 1) return;
  const next = [...tabs.value];
  const [item] = next.splice(currentIndex, 1);
  if (!item) return;
  next.splice(targetIndex, 0, item);
  layoutStore.openTabs = next;
}
</script>
