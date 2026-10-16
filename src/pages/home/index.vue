<script setup lang="ts">
import { $t } from '@/locales';
defineOptions({ name: 'Home' });
</script>

<template>
  <section class="h-full flex-col gap-20px p-24px" data-testid="nds-home">
    <h1 class="text-28px font-600">{{ $t('system.title') }}</h1>
    <p class="text-16px">{{ $t('route.home') }}</p>
    <div class="rounded-12px bg-container p-24px">
      <p>Quasar · Vue · TypeScript</p>
      <p class="mt-12px">V1 基座：静态导航、布局、主题、国际化和独立请求扩展。</p>
    </div>
  </section>
</template>
