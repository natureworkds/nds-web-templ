<script setup lang="ts">
import { $t } from '@/locales';
import RequestDemo from '@/components/common/request-demo.vue';
import RuoyiRequestDemo from '@/components/common/ruoyi-request-demo.vue';
import { getRuntimeConfig } from '@/config/runtime';
defineOptions({ name: 'Home' });
const showDemo = import.meta.env.DEV || getRuntimeConfig().requestDemo;
</script>

<template>
  <section class="h-full flex-col gap-20px p-24px" data-testid="nds-home">
    <h1 class="text-28px font-600">{{ $t('system.title') }}</h1>
    <p class="text-16px">{{ $t('route.home') }}</p>
    <div class="rounded-12px bg-container p-24px">
      <p>Quasar · Vue · TypeScript</p>
      <p class="mt-12px">V1 基座：静态导航、布局、主题、国际化和独立请求扩展。</p>
    </div>
    <RequestDemo v-if="showDemo" />
    <RuoyiRequestDemo v-if="showDemo" />
  </section>
</template>
