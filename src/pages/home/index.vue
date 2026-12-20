<template>
  <div class="flex flex-col gap-4" data-testid="home-page">
    <div class="nds-card flex flex-col gap-2">
      <h2 class="m-0 text-lg font-semibold">NDS 3.0 纯净宿主基线</h2>
      <p class="m-0 text-sm text-[var(--td-text-color-secondary)]">
        单一 TDesign 生态 · 纯 Less + CSS Variables · 显式模块化路由 · App-as-a-Plugin 事务装卸
      </p>
      <div class="flex flex-wrap gap-2 mt-2">
        <t-tag theme="success" variant="light" data-testid="runtime-origins-tag">
          Origins: {{ originSummary }}
        </t-tag>
        <t-tag theme="primary" variant="light" data-testid="plugin-count-tag">
          Active Plugins: {{ pluginCount }} ({{ pluginIds }})
        </t-tag>
        <t-tag theme="default" variant="light" data-testid="home-session-counter">
          Session Counter: {{ layoutStore.sessionCounter }}
        </t-tag>
      </div>
    </div>

    <div class="nds-card flex flex-wrap items-center gap-2">
      <t-button size="small" theme="primary" data-testid="goto-detail-btn" @click="router.push('/workspace/detail/42')">
        深链接 /workspace/detail/42
      </t-button>
      <t-button size="small" variant="outline" data-testid="goto-demo-map" @click="router.push('/demo-map/view')">
        业务域 A (/demo-map/view)
      </t-button>
      <t-button
        size="small"
        variant="outline"
        data-testid="goto-demo-dispatch"
        @click="router.push('/demo-dispatch/view')"
      >
        业务域 B (/demo-dispatch/view)
      </t-button>
      <t-button size="small" theme="success" data-testid="load-remote-bundle-btn" @click="loadRemoteDemo">
        热插拔加载远程插件包
      </t-button>
      <span v-if="remoteStatus" class="text-xs" data-testid="remote-load-status">{{ remoteStatus }}</span>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <component :is="host?.slots['demo-map.widget']" v-if="host?.slots['demo-map.widget']" />
      <component :is="host?.slots['demo-dispatch.widget']" v-if="host?.slots['demo-dispatch.widget']" />
    </div>

    <component :is="host?.slots['remote-bundle.widget']" v-if="host?.slots['remote-bundle.widget']" />
  </div>
</template>

<script setup lang="ts">
import { computed, inject, ref } from 'vue';
import { useRouter } from 'vue-router';
import { getRuntimeConfig } from '../../config/runtime';
import type { PluginHost } from '../../plugins/host/plugin-host';
import { useLayoutStore } from '../../stores/layout';

const router = useRouter();
const host = inject<PluginHost>('nds-plugin-host');
const layoutStore = useLayoutStore();
const runtimeConfig = getRuntimeConfig();
const remoteStatus = ref('');

const originSummary = computed(() => runtimeConfig.origins.map(o => o.tag).join(', '));
const pluginCount = computed(() => host?.activeMap.size ?? 0);
const pluginIds = computed(() => [...(host?.activeMap.keys() ?? [])].join(', '));

async function loadRemoteDemo() {
  if (!host) return;
  remoteStatus.value = 'LOADING';
  try {
    const manifestUrl =
      new URLSearchParams(window.location.search).get('remoteManifest') || 'http://127.0.0.1:19541/manifest.json';
    const res = await host.loadRemoteManifest(manifestUrl);
    remoteStatus.value = `LOADED:${res.instance.pluginId}@${res.instance.version}`;
  } catch (err) {
    remoteStatus.value = `ERROR:${(err as Error).message}`;
  }
}
</script>
