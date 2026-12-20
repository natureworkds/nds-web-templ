<template>
  <div class="nds-card flex flex-col gap-2" data-testid="demo-map-view">
    <div class="flex items-center justify-between">
      <h3 class="m-0 text-base font-semibold">Demo Map（无壳业务域 A）</h3>
      <t-tag size="small" theme="success" variant="light">Namespace: demo-map.*</t-tag>
    </div>
    <div class="text-sm" data-testid="demo-map-coords">
      当前坐标：{{ state.lng }}, {{ state.lat }}（Zoom {{ state.zoom }} / Caller: {{ state.lastCaller }}）
    </div>
  </div>
</template>

<script setup lang="ts">
import { demoMapState } from '../state';

const state = demoMapState;
</script>
