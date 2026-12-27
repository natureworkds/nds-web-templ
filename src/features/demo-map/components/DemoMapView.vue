<template>
  <div class="nds-card flex flex-col gap-2" data-testid="demo-map-view">
    <div class="flex items-center justify-between">
      <h3 class="m-0 text-base font-semibold">Demo Map（无壳业务域 A）</h3>
      <t-tag size="small" theme="success" variant="light">Namespace: demo-map.*</t-tag>
    </div>
    <div class="text-sm" data-testid="demo-map-coords">
      当前坐标：{{ state.lng }}, {{ state.lat }}（Zoom {{ state.zoom }} / Caller: {{ state.lastCaller }}）
    </div>
    <div>
      <t-button size="small" theme="danger" variant="outline" v-if="canCapability('plugin:unload:demo-map')" data-testid="unload-demo-map-btn" @click="unloadSelf">
        安全卸载当前插件 (R18)
      </t-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { inject } from 'vue';
import type { PluginHost } from '@nds/platform-runtime';
import { demoMapState } from '../state';

const state = demoMapState;
const host = inject<PluginHost>('nds-plugin-host');
const canCapability=inject<(permission:string)=>boolean>('nds-capability',()=>true);

function unloadSelf() {
  if(canCapability('plugin:unload:demo-map'))void host?.unloadPlugin('demo-map');
}
</script>
