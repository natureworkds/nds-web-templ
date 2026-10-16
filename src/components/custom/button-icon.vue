<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import type { VNode } from 'vue';
import type { PopoverPlacement } from 'naive-ui';
import { twMerge } from 'tailwind-merge';
defineOptions({ name: 'ButtonIcon', inheritAttrs: false });
const props = withDefaults(
  defineProps<{
    class?: string;
    icon?: string;
    localIcon?: string;
    tooltipContent?: string;
    tooltipPlacement?: PopoverPlacement;
    popconfirmContent?: string | VNode;
    showPopconfirmIcon?: boolean;
    zIndex?: number;
    quaternary?: boolean;
  }>(),
  {
    class: '',
    tooltipContent: '',
    tooltipPlacement: 'bottom',
    popconfirmContent: '',
    showPopconfirmIcon: true,
    zIndex: 98,
    quaternary: true
  }
);
const emit = defineEmits<{ positiveClick: [] }>();
const attrs = useAttrs();
const quaternary = computed(() => !(attrs.text || attrs.dashed || attrs.ghost) && props.quaternary);
</script>
<template>
  <NTooltip :placement="tooltipPlacement" :z-index="zIndex" :disabled="!tooltipContent">
    <template #trigger>
      <NPopconfirm
        :show-icon="showPopconfirmIcon"
        :disabled="!popconfirmContent"
        @positive-click="emit('positiveClick')"
      >
        <template #default>
          <component :is="popconfirmContent" v-if="typeof popconfirmContent !== 'string'" />
          <template v-else>{{ popconfirmContent }}</template>
        </template>
        <template #trigger>
          <NButton :quaternary="quaternary" :class="twMerge('h-[36px] text-icon', props.class)" v-bind="attrs">
            <div class="flex-center gap-8px">
              <slot><SvgIcon :icon="icon" :local-icon="localIcon" /></slot>
            </div>
          </NButton>
        </template>
      </NPopconfirm>
    </template>
    {{ tooltipContent }}
  </NTooltip>
</template>
