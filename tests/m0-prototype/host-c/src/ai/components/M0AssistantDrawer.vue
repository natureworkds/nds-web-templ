<template>
  <t-drawer v-model:visible="aiDrawerOpen" header="NDS AI 助手 (M0 Lazy)" size="420px">
    <div class="flex flex-col gap-3" data-testid="ai-drawer-body">
      <div class="text-xs text-gray-500" data-testid="ai-engine-status">
        Engine: {{ chatLoaded ? 'READY (@tdesign-vue-next/chat)' : 'LOADING' }}
      </div>
      <div class="flex gap-2">
        <t-button size="small" data-testid="ai-send-normal" @click="run('normal')">发送流式测试</t-button>
        <t-button size="small" data-testid="ai-send-slow" @click="run('slow')">发送慢流</t-button>
        <t-button size="small" theme="warning" data-testid="ai-abort-btn" @click="transport.abort()">中断</t-button>
        <t-button size="small" theme="danger" data-testid="ai-send-fail" @click="run('fail')">故障注入</t-button>
      </div>
      <div class="p-3 bg-gray-100 rounded min-h-24 text-sm whitespace-pre-wrap" data-testid="ai-stream-output">
        {{ output }}
      </div>
      <div v-if="errorMsg" class="p-2 bg-red-50 text-red-700 rounded text-xs" data-testid="ai-error-banner">
        {{ errorMsg }}
      </div>
    </div>
  </t-drawer>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { aiDrawerOpen } from '../entry';
import { createM0ChatTransport, ensureChatEngineLoaded } from '../engine';

const transport = createM0ChatTransport();
const chatLoaded = ref(false);
const output = ref('');
const errorMsg = ref('');

onMounted(async () => {
  const mod = await ensureChatEngineLoaded();
  chatLoaded.value = Boolean(mod);
});

function run(mode: 'normal' | 'slow' | 'fail') {
  output.value = '';
  errorMsg.value = '';
  void transport.sendPrompt('M0 probe', mode, {
    onChunk(delta) {
      output.value += delta;
    },
    onDone() {
      output.value += '\n[COMPLETED]';
    },
    onError(msg) {
      errorMsg.value = msg;
    }
  });
}
</script>
