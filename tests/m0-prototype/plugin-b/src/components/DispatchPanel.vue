<template>
  <div class="flex flex-col gap-2" data-testid="plugin-b-panel">
    <div class="flex gap-2">
      <t-button size="small" theme="primary" data-testid="plugin-b-flyto" @click="triggerFlyTo">
        跨插件调用 map.flyTo
      </t-button>
      <t-button size="small" data-testid="plugin-b-call-services" @click="callBackends">
        测试多后端隔离 (R07)
      </t-button>
    </div>
    <div class="text-xs" data-testid="plugin-b-dispatch-result">Dispatch: {{ dispatchResult }}</div>
    <div class="text-xs" data-testid="plugin-b-event-result">Event: {{ lastEvent }}</div>
    <div class="text-xs" data-testid="plugin-b-service-a">Service A: {{ svcAResult }}</div>
    <div class="text-xs" data-testid="plugin-b-service-b">Service B: {{ svcBResult }}</div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { pluginBRuntime } from '../runtime';

const dispatchResult = ref('IDLE');
const lastEvent = ref('NONE');
const svcAResult = ref('IDLE');
const svcBResult = ref('IDLE');

pluginBRuntime.onMoved = payload => {
  lastEvent.value = JSON.stringify(payload);
};

async function triggerFlyTo() {
  const ctx = pluginBRuntime.ctx;
  if (!ctx) return;
  const res = await ctx.actions.dispatch('map.flyTo', { lng: 121.5, lat: 31.2, zoom: 14 });
  dispatchResult.value = JSON.stringify(res);
}

async function callBackends() {
  const ctx = pluginBRuntime.ctx;
  if (!ctx) return;
  const resA = await ctx.getRequestClient('service-a').get('/profile');
  const resB = await ctx.getRequestClient('service-b').get('/weather');
  svcAResult.value = JSON.stringify(resA);
  svcBResult.value = JSON.stringify(resB);
}
</script>
