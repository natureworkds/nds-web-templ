<template>
  <div
    class="nds-admin-tabs"
    :style="{ top: ctx.state.showHeader && ctx.state.isHeaderFixed ? 'var(--nds-header-height)' : '0px' }"
    data-testid="admin-tab-bar"
  >
    <t-tabs
      theme="card"
      drag-sort
      :value="ctx.navigation.current.path"
      @change="navigate"
      @remove="({ value }) => close([String(value)])"
      @drag-sort="sortTabs"
    >
      <t-tab-panel
        v-for="tab in tabs"
        :key="tab.path"
        :value="tab.path"
        :removable="tab.path !== ctx.navigation.homePath"
        :draggable="tab.path !== ctx.navigation.homePath"
      >
        <template #label>
          <t-dropdown
            :options="getTabOptions(tab.path)"
            trigger="context-menu"
            :popup-props="tabContextPopup"
            @click="({ value }) => handleMenu(tab.path, String(value))"
          >
            <span :data-testid="`admin-tab-${tab.name || tab.path}`">
              <HomeIcon
                v-if="tab.path === ctx.navigation.homePath"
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
import { computed } from 'vue';
import { HomeIcon } from 'tdesign-icons-vue-next';
import { useAdminShell } from './context';

const ctx = useAdminShell();
const tabs = computed(() => ctx.state.tabs);
// Official TDesign 1.21.1 popup layer is 5500. A deliberate tab context
// action must remain clickable above an incidental header hover menu.
const tabContextPopup = { zIndex: 5501 };
function navigate(value: string | number) {
  const tab = tabs.value.find(item => item.path === String(value));
  if (tab) void ctx.navigation.navigate({ type: 'route', path: tab.fullPath || tab.path });
}
async function close(paths: string[]) {
  const targets = new Set(paths.filter(path => path !== ctx.navigation.homePath));
  const active = ctx.navigation.current.path;
  const currentIndex = tabs.value.findIndex(tab => tab.path === active);
  const survivors = tabs.value.filter(tab => !targets.has(tab.path));
  if (targets.has(active)) {
    const fallback = survivors[Math.min(currentIndex, survivors.length - 1)] || survivors[0];
    if (fallback) {
      const ok = await ctx.navigation.navigate({ type: 'route', path: fallback.fullPath || fallback.path });
      if (!ok || targets.has(ctx.navigation.current.path)) return;
    }
  }
  for (const path of targets) ctx.actions.closeTab(path);
}
function getTabOptions(path: string) {
  const index = tabs.value.findIndex(tab => tab.path === path);
  return [
    { content: '关闭当前', value: 'current', disabled: path === ctx.navigation.homePath },
    { content: '关闭左侧', value: 'left', disabled: index <= 1 },
    { content: '关闭右侧', value: 'right', disabled: index === tabs.value.length - 1 },
    { content: '关闭其他', value: 'other', disabled: tabs.value.length <= 2 }
  ];
}
function handleMenu(path: string, action: string) {
  const index = tabs.value.findIndex(tab => tab.path === path);
  if (action === 'current') void close([path]);
  else if (action === 'left') void close(tabs.value.slice(0, index).map(tab => tab.path));
  else if (action === 'right') void close(tabs.value.slice(index + 1).map(tab => tab.path));
  else if (action === 'other') void close(tabs.value.filter(tab => tab.path !== path).map(tab => tab.path));
}
function sortTabs({ currentIndex, targetIndex }: { currentIndex: number; targetIndex: number }) {
  if (currentIndex < 1 || targetIndex < 1) return;
  const next = [...tabs.value];
  const [item] = next.splice(currentIndex, 1);
  if (!item) return;
  next.splice(targetIndex, 0, item);
  ctx.actions.reorderTabs(next);
}
</script>
