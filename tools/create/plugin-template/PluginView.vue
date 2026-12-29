<script setup lang="ts">
import { ref } from 'vue';
import { Button as TButton } from 'tdesign-vue-next';
import statusIcon from './status.svg';
import './plugin-view.css';

defineProps<{ title: string; identity: string; testId: string }>();
const emit = defineEmits<{ increment: [count: number] }>();
const count = ref(0);
function increment() {
  count.value += 1;
  emit('increment', count.value);
}
</script>

<template>
  <section class="nds-scaffold-plugin-view" :data-testid="testId">
    <img :src="statusIcon" alt="" width="24" height="24" />
    <h2>{{ title }}</h2>
    <p>{{ identity }}</p>
    <t-button data-testid="plugin-increment" @click="increment">计数 {{ count }}</t-button>
  </section>
</template>
