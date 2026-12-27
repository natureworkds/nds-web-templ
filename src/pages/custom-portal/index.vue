<template>
  <section data-testid="custom-portal-page">
    <h2>独立应用门户</h2>
    <p>该本地扩展使用 Blank 能力和独立局部 Token，不加载后台导航或主题工作室。</p>
    <t-button variant="outline" data-testid="custom-back-home" @click="router.push({ name: 'dashboard-base' })">返回首页</t-button>
  </section>
</template>
<script setup lang="ts">
import { useRouter } from 'vue-router';
const router=useRouter();
</script>
