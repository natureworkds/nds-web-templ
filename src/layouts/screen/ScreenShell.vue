<template>
  <div
    ref="viewportRef"
    class="w-screen h-screen overflow-hidden relative bg-[var(--td-bg-color-page)] text-[var(--td-text-color-primary)]"
    theme-mode="dark"
    data-shell="screen"
    :data-screen-mode="layoutStore.screenMode"
    data-testid="screen-shell"
  >
    <t-config-provider :global-config="providerConfig">
      <div
        class="w-full h-full relative"
        :style="stageStyle"
        data-testid="screen-stage"
      >
        <slot />
      </div>

      <!-- Bottom floating ScreenCommandBar -->
      <div
        class="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full border border-[var(--nds-panel-border)] bg-[var(--nds-panel-bg)] flex items-center gap-3 shadow-lg"
        data-testid="screen-command-bar"
      >
        <t-button size="small" variant="outline" data-testid="screen-mode-toggle" @click="toggleScreenMode">
          模式：{{ layoutStore.screenMode }}
        </t-button>
        <t-button size="small" theme="primary" data-testid="screen-open-ai" @click="openAiAssistant('大屏态势分析')">
          AI 指令条
        </t-button>
        <t-button size="small" variant="text" data-testid="screen-back-admin" @click="router.push({ name: 'dashboard-base' })">
          返回 AdminShell
        </t-button>
      </div>

      <!-- Dedicated popup mount container inside screen dark theme domain (R13) -->
      <div ref="popupRootRef" class="fixed inset-0 pointer-events-none z-50" data-screen-popup-root="true" />
    </t-config-provider>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { openAiAssistant } from '../../ai/entry';
import { useLayoutStore } from '../../stores/layout';

const DESIGN_WIDTH = 1920;
const DESIGN_HEIGHT = 1080;

const router = useRouter();
const layoutStore = useLayoutStore();
const viewportRef = ref<HTMLElement | null>(null);
const popupRootRef = ref<HTMLElement | null>(null);
const scaleRatio = ref(1);

const providerConfig = {
  classPrefix: 't'
};

function updateScale() {
  const el = viewportRef.value;
  if (!el) return;
  const rx = el.clientWidth / DESIGN_WIDTH;
  const ry = el.clientHeight / DESIGN_HEIGHT;
  scaleRatio.value = Math.min(rx, ry);
}

let observer: ResizeObserver | null = null;

onMounted(() => {
  document.documentElement.setAttribute('data-active-shell', 'screen');
  updateScale();
  if (viewportRef.value && typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(updateScale);
    observer.observe(viewportRef.value);
  }
});

onBeforeUnmount(() => {
  observer?.disconnect();
  if (document.documentElement.getAttribute('data-active-shell') === 'screen') {
    document.documentElement.setAttribute('data-active-shell', 'admin');
  }
});

const stageStyle = computed(() => {
  if (layoutStore.screenMode === 'fluid-hud') {
    return { width: '100%', height: '100%' };
  }
  return {
    width: `${DESIGN_WIDTH}px`,
    height: `${DESIGN_HEIGHT}px`,
    transform: `scale(${scaleRatio.value})`,
    transformOrigin: 'top left'
  };
});

function toggleScreenMode() {
  layoutStore.setScreenMode(layoutStore.screenMode === 'scale' ? 'fluid-hud' : 'scale');
}
</script>
