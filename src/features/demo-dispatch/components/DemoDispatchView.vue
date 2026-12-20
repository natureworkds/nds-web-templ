<template>
  <div class="nds-card flex flex-col gap-3" data-testid="demo-dispatch-view">
    <div class="flex items-center justify-between">
      <h3 class="m-0 text-base font-semibold">Demo Dispatch（无壳业务域 B）</h3>
      <t-tag size="small" theme="primary" variant="light">Requires: demo-map</t-tag>
    </div>
    <div class="flex gap-2">
      <t-button size="small" theme="primary" data-testid="demo-dispatch-flyto-btn" @click="dispatchFlyTo">
        跨模块调度 demo-map.flyTo
      </t-button>
    </div>
    <div class="text-xs" data-testid="demo-dispatch-result">Dispatch Result: {{ resultText }}</div>
    <div class="text-xs" data-testid="demo-dispatch-event">Last Event: {{ eventText }}</div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { z } from 'zod';
import { demoDispatchRuntime } from '../runtime';

const resultText = ref('IDLE');
const eventText = ref('NONE');

demoDispatchRuntime.onMoved = payload => {
  eventText.value = JSON.stringify(payload);
};

async function dispatchFlyTo() {
  const ctx = demoDispatchRuntime.ctx;
  if (!ctx) return;
  const res = await ctx.actions.dispatchDynamic(
    'demo-map.flyTo',
    { lng: 121.47, lat: 31.23, zoom: 14 },
    z.object({ success: z.boolean(), lng: z.number(), lat: z.number() })
  );
  resultText.value = JSON.stringify(res);
}
</script>
