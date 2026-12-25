<template>
  <section class="nds-card flex flex-col gap-3" :data-testid="String(route.name) + '-page'">
    <h2 class="m-0 text-lg font-semibold">{{ route.meta.title }}</h2>
    <div class="text-sm">
      {{
        [route.meta.groupTitle, ...(route.meta.menuGroups ?? []).map(group => group.label), route.meta.title].join(
          ' / '
        )
      }}
    </div>
    <code class="text-[var(--td-text-color-secondary)]">{{ route.path }}</code>
    <div>
      <t-button variant="outline" @click="router.push({ name: third ? 'workspace-level-4' : 'workspace-level-3' })">
        {{ third ? '进入四级页面' : '返回三级页面' }}
      </t-button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();
const third = computed(() => route.name === 'workspace-level-3');
</script>
