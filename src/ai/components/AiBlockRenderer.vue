<template>
  <div class="nds-card flex flex-col gap-2" :data-testid="`ai-block-${blockType}`">
    <div v-if="!isAvailable" class="p-3 rounded bg-[var(--td-bg-color-secondarycontainer)] text-xs text-[var(--td-text-color-secondary)]" data-testid="ai-block-unavailable">
      组件已停用/不可用（{{ unavailableReason }}）
    </div>
    <template v-else>
      <div class="flex items-center justify-between text-xs text-[var(--td-text-color-secondary)]">
        <span>卡片：{{ blockEntry?.spec.title }}</span>
        <span>白名单动作：{{ (blockEntry?.spec.allowedActions ?? []).join(', ') || 'NONE' }}</span>
      </div>
      <component :is="resolvedComponent" v-bind="parsedProps" />
      <div class="flex flex-wrap gap-2 pt-1 border-t border-[var(--nds-panel-border)]">
        <t-button
          size="small"
          theme="primary"
          variant="outline"
          v-if="access.can('map:read')" data-testid="ai-block-allowed-btn"
          @click="triggerBlockAction('demo-map.flyTo', { lng: 113.26, lat: 23.13, zoom: 13 })"
        >
          卡片白名单动作 (demo-map.flyTo)
        </t-button>
        <t-button
          size="small"
          theme="danger"
          variant="outline"
          v-if="auth.mode==='demo'" data-testid="ai-block-forbidden-btn"
          @click="triggerBlockAction('demo-map.resetAll', { reason: 'unauthorized-card-click' })"
        >
          测试卡片越权动作
        </t-button>
      </div>
      <div v-if="actionFeedback" class="text-xs" data-testid="ai-block-feedback">{{ actionFeedback }}</div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, inject, onErrorCaptured, provide, ref } from 'vue';
import type { PluginHost } from '@nds/platform-runtime';
import { useAccess } from '../../hooks/access';
import { useAuthStore } from '../../stores/auth';

const props = defineProps<{
  blockType: string;
  blockProps?: Record<string, unknown>;
  ownerId: string;
  instanceId: string;
}>();

const host = inject<PluginHost>('nds-plugin-host');
const access=useAccess();
const auth=useAuthStore();
const renderError = ref<string | null>(null);
const actionFeedback = ref('');

onErrorCaptured(err => {
  renderError.value = err instanceof Error ? err.message : String(err);
  return false;
});

const blockEntry = computed(() => host?.blocks.getBlock(props.blockType));
const instanceAlive = computed(() => host?.activeMap.get(props.ownerId)?.instanceId === props.instanceId);

const parsedResult = computed(() => {
  if (!blockEntry.value) return { ok: false, data: {} };
  const parsed = blockEntry.value.spec.propsSchema.safeParse(props.blockProps ?? {});
  return parsed.success ? { ok: true, data: parsed.data as Record<string, unknown> } : { ok: false, data: {} };
});

const isAvailable = computed(() => Boolean(instanceAlive.value && blockEntry.value && access.canCapability('block:'+props.blockType) && host?.blocks.canAccessBlock(props.blockType,props.instanceId) && parsedResult.value.ok && !renderError.value));

const unavailableReason = computed(() => {
  if (renderError.value) return `渲染异常: ${renderError.value}`;
  if (!instanceAlive.value) return '所属插件已卸载或已热更新';
  if (!blockEntry.value) return '卡片未在白名单注册';
  if(!access.canCapability('block:'+props.blockType))return '当前会话无权访问卡片';
  return '卡片入参未通过 Schema 校验';
});

const parsedProps = computed(() => parsedResult.value.data);

const resolvedComponent = computed(() => {
  const comp = blockEntry.value?.spec.component;
  if (!comp) return null;
  return typeof comp === 'function' ? defineAsyncComponent(comp as () => Promise<never>) : comp;
});

async function triggerBlockAction(actionName: string, input: unknown) {
  if (!host || !isAvailable.value) {
    actionFeedback.value = 'BLOCKED: 组件已停用/不可用';
    return;
  }
  if (!host.blocks.canTriggerAction(props.blockType, actionName)) {
    actionFeedback.value = `BLOCKED: 卡片 "${props.blockType}" 无权触发动作 "${actionName}"`;
    return;
  }
  try {
    const res = await host.actions.requestAiAction(actionName, input, { expectedInstanceId: props.instanceId });
    actionFeedback.value = `OK: ${JSON.stringify(res)}`;
  } catch (err) {
    actionFeedback.value = `BLOCKED: ${(err as Error).message}`;
  }
}

provide('nds-block-trigger', triggerBlockAction);
</script>
