<template>
  <div class="nds-card text-center flex flex-col gap-3" data-testid="not-found-page">
    <h2 class="m-0 text-xl font-semibold">404</h2>
    <p class="m-0 text-sm text-[var(--td-text-color-secondary)]">未找到对应页面</p>
    <div>
      <t-button theme="primary" size="small" @click="router.push('/')">返回工作台</t-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';

const router = useRouter();
</script>
