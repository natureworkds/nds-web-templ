<template>
  <div class="nds-card flex flex-col gap-3" data-testid="workspace-detail-page">
    <h2 class="m-0 text-lg font-semibold">深链接详情页</h2>
    <div class="text-sm" data-testid="detail-param-id">当前路由参数 ID：{{ route.params.id }}</div>
    <div>
      <t-button size="small" variant="outline" @click="router.push({ name: 'dashboard-base' })">返回首页</t-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();
</script>
