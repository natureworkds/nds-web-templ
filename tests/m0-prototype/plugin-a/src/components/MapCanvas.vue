<template>
  <div class="nds-map-a-panel" data-testid="plugin-a-panel">
    <div class="flex items-center justify-between mb-2">
      <span class="nds-map-a-badge" data-testid="plugin-a-version">
        Plugin A v{{ version }} ({{ variant }})
      </span>
      <t-tag theme="success" size="small" data-testid="plugin-a-tdesign-tag">TDesign Shared OK</t-tag>
    </div>
    <canvas ref="canvasRef" width="320" height="120" data-testid="plugin-a-canvas" />
    <div class="text-xs mt-2" data-testid="plugin-a-coords">
      Target: {{ state.lng }}, {{ state.lat }} (zoom {{ state.zoom }})
    </div>
    <div class="text-xs" data-testid="plugin-a-worker-status">
      Worker: {{ state.workerResult }} | Asset: {{ state.assetLayer }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { mapState, pluginVersion, pluginVariant } from '../state';

const canvasRef = ref<HTMLCanvasElement | null>(null);
const state = mapState;
const version = pluginVersion;
const variant = pluginVariant;
let rafId = 0;

function draw() {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = version === '1.1.0' ? '#0f172a' : '#1e293b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = version === '1.1.0' ? '#38bdf8' : '#10b981';
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px monospace';
  ctx.fillText(`v${version} (${state.lng.toFixed(1)}, ${state.lat.toFixed(1)})`, 20, 64);
  rafId = requestAnimationFrame(draw);
}

onMounted(() => {
  draw();
});

onBeforeUnmount(() => {
  cancelAnimationFrame(rafId);
});
</script>
