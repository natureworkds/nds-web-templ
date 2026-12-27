<template>
  <section data-testid="unsupported-shell-page" style="text-align:center">
    <h2>当前产品不支持此页面壳</h2>
    <p>页面未加载。请返回已支持的入口。</p>
    <t-button theme="primary" @click="router.push({ name: 'dashboard-base' })">返回首页</t-button>
  </section>
</template>
<script setup lang="ts">
import { useRouter } from 'vue-router';
const router=useRouter();
</script>
