<script setup lang="ts">
import { computed } from 'vue';
import { resolveIframeUrl } from '@/utils/iframe-url';
interface Props {
  url: string;
}

const props = defineProps<Props>();
const source = computed(() => resolveIframeUrl(props.url, window.location.origin));
</script>

<template>
  <div class="h-full">
    <iframe v-if="source" id="iframePage" title="嵌入页面" class="size-full" :src="source"></iframe>
    <p v-else role="alert">Invalid iframe URL / 无效的嵌入页面地址</p>
  </div>
</template>

<style scoped></style>
