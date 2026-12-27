<template>
  <div
    ref="viewportRef"
    class="nds-screen-shell"
    theme-mode="dark"
    data-shell="screen"
    :data-screen-mode="mode"
    data-testid="screen-shell"
  >
    <t-config-provider :global-config="providerConfig">
      <div class="nds-screen-stage" :style="stageStyle" data-testid="screen-stage">
        <slot />
      </div>

      <!-- Bottom floating ScreenCommandBar -->
      <div
        class="nds-screen-command-bar"
        data-testid="screen-command-bar"
      >
        <t-button v-if="modeSwitchEnabled!==false" size="small" variant="outline" data-testid="screen-mode-toggle" @click="toggleScreenMode">
          模式：{{ mode }}
        </t-button>
        <t-button v-if="onCommand" size="small" theme="primary" data-testid="screen-open-ai" @click="onCommand()">
          AI 指令条
        </t-button>
        <t-button
          v-if="onReturn"
          size="small"
          variant="text"
          data-testid="screen-back-admin"
          @click="onReturn()"
        >
          返回 AdminShell
        </t-button>
      </div>

      <!-- Dedicated popup mount container inside screen dark theme domain (R13) -->
      <div ref="popupRootRef" class="nds-screen-popup-root" data-screen-popup-root="true" />
    </t-config-provider>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { ScreenScaleMode } from '../screen';
const props = withDefaults(defineProps<{ mode: ScreenScaleMode; modeSwitchEnabled?: boolean; onCommand?: () => void; onReturn?: () => void }>(), {modeSwitchEnabled:true});
const emit = defineEmits<{ 'update:mode': [mode: ScreenScaleMode] }>();
const DESIGN_WIDTH = 1920;
const DESIGN_HEIGHT = 1080;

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
let windowResize = false;

onMounted(() => {
  updateScale();
  if (viewportRef.value && typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(updateScale);
    observer.observe(viewportRef.value);
  } else {
    window.addEventListener('resize', updateScale); windowResize = true;
  }
});

onBeforeUnmount(() => {
  observer?.disconnect();
  if (windowResize) window.removeEventListener('resize', updateScale);
});

const stageStyle = computed(() => {
  if (props.mode === 'fluid-hud') {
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
  if(props.modeSwitchEnabled===false)return;
  emit('update:mode', props.mode === 'scale' ? 'fluid-hud' : 'scale');
}
</script>

<style lang="less">
.nds-screen-shell { width:100vw; height:100vh; overflow:hidden; position:relative; background:var(--td-bg-color-page); color:var(--td-text-color-primary); }
.nds-screen-stage { width:100%; height:100%; position:relative; }
.nds-screen-command-bar { position:fixed; bottom:1rem; left:50%; transform:translateX(-50%); z-index:40; padding:.5rem 1rem; border-radius:9999px; background:var(--nds-panel-bg,var(--td-bg-color-container)); display:flex; align-items:center; gap:.75rem; box-shadow:0 10px 15px -3px rgba(0,0,0,.1),0 4px 6px -4px rgba(0,0,0,.1); }
/* A zero-area positioned portal host creates no full-screen hit surface.
   Visible and closed popup components retain their native pointer-event states. */
.nds-screen-popup-root { position:absolute; top:0; left:0; width:0; height:0; overflow:visible; z-index:50; }
</style>
