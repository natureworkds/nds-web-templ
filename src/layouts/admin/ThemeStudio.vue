<template>
  <ThemeStudio @close="emit('close')" />
</template>
<script setup lang="ts">
import { ThemeStudio } from '@nds/theme-studio/editor';
import '@nds/theme-studio/editor.css';
const emit = defineEmits<{ close: [] }>();
</script>
