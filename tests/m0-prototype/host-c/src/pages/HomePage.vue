<template>
  <div class="flex flex-col gap-4" data-testid="m0-workbench">
    <div class="p-4 bg-white rounded border flex flex-wrap gap-2 items-center">
      <t-button size="small" data-testid="load-a-v1" @click="loadPlugin('plugin-a-v100')">加载 Plugin A v1.0.0</t-button>
      <t-button size="small" data-testid="load-a-v11" @click="loadPlugin('plugin-a-v110')">热更 Plugin A v1.1.0</t-button>
      <t-button size="small" data-testid="load-a-conflict" @click="loadPlugin('plugin-a-conflict')">加载冲突版 A</t-button>
      <t-button size="small" theme="danger" data-testid="unload-a" @click="unload('nds-plugin-map')">卸载 Plugin A</t-button>
      <t-button size="small" data-testid="load-b" @click="loadPlugin('plugin-b-v100')">加载 Plugin B</t-button>
      <t-button size="small" theme="warning" data-testid="load-bad-sri" @click="loadPlugin('plugin-a-bad-sri')">测试 SRI 篡改</t-button>
      <t-button size="small" theme="warning" data-testid="load-bad-cap" @click="loadPlugin('plugin-a-bad-cap')">测试能力缺失</t-button>
    </div>

    <div class="p-3 bg-white rounded border text-xs" data-testid="host-status">
      <div>Last Error: <span data-testid="last-error">{{ lastError || 'NONE' }}</span></div>
      <div>Active Plugins: <span data-testid="active-plugins">{{ activeList }}</span></div>
      <div>Singleton Check (A): <span data-testid="singleton-result">{{ singletonJson }}</span></div>
      <div>Dispose Count (A): <span data-testid="dispose-count-a">{{ host.disposeCounts['nds-plugin-map'] ?? 0 }}</span></div>
    </div>

    <div class="grid grid-cols-2 gap-4">
      <section class="p-4 bg-white rounded border" data-testid="slot-map-container">
        <div class="text-sm font-medium mb-2">Slot: map-canvas</div>
        <component :is="host.slots['map-canvas']" v-if="host.slots['map-canvas']" />
        <div v-else class="text-xs text-gray-400" data-testid="slot-map-empty">未挂载地图插件</div>
      </section>
      <section class="p-4 bg-white rounded border" data-testid="slot-dispatch-container">
        <div class="text-sm font-medium mb-2">Slot: dispatch-panel</div>
        <component :is="host.slots['dispatch-panel']" v-if="host.slots['dispatch-panel']" />
        <div v-else class="text-xs text-gray-400">未挂载消费方插件 B</div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, ref } from 'vue';
import { getM0RuntimeConfig } from '../config/runtime';
import type { M0PluginHost } from '../plugins/host/plugin-host';

const host = inject<M0PluginHost>('nds-m0-plugin-host')!;
const lastError = ref('');
const singletonJson = ref('N/A');

const activeList = computed(() =>
  [...host.activeMap.values()].map(item => `${item.pluginId}@${item.version}`).join(', ') || 'NONE'
);

async function loadPlugin(key: string) {
  lastError.value = '';
  try {
    const { pluginCdnBase } = getM0RuntimeConfig();
    await host.loadFromManifestUrl(`${pluginCdnBase}/${key}/manifest.json`);
    if (key.startsWith('plugin-a')) {
      singletonJson.value = JSON.stringify(host.verifySingleton('nds-plugin-map'));
    }
  } catch (err) {
    lastError.value = (err as Error).message;
  }
}

async function unload(id: string) {
  lastError.value = '';
  await host.unloadPlugin(id);
}
</script>
