<template>
  <t-drawer v-model:visible="aiDrawerOpen" header="NDS 3.0 AI 助手" size="480px">
    <div class="flex flex-col gap-3" data-testid="copilot-drawer">
      <t-tag theme="primary" variant="light" data-testid="copilot-status">
        {{ ready ? 'ChatEngine 已按需就绪' : '正在按需加载 @tdesign-vue-next/chat...' }}
      </t-tag>

      <div v-if="aiPresetPrompt" class="nds-card text-xs">预置提示词：{{ aiPresetPrompt }}</div>

      <!-- ContextHub redacted context preview (R19) -->
      <div class="nds-card flex flex-col gap-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold">ContextHub 脱敏上下文 (R19)</span>
          <t-button size="small" variant="outline" data-testid="copilot-collect-ctx" @click="refreshContext">
            采集上下文
          </t-button>
        </div>
        <pre class="m-0 text-xs overflow-auto max-h-28 bg-[var(--td-bg-color-page)] p-2 rounded" data-testid="copilot-ctx-output">{{ contextPreview }}</pre>
      </div>

      <!-- Generative UI Whitelist Card (R21) -->
      <div class="flex flex-col gap-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold">白名单动态卡片 (Generative UI)</span>
          <t-button size="small" variant="outline" data-testid="copilot-spawn-card" @click="spawnMapCard">
            生成地图卡片
          </t-button>
        </div>
        <AiBlockRenderer
          v-for="item in historyCards"
          :key="item.key"
          :block-type="item.blockType"
          :owner-id="item.ownerId"
          :instance-id="item.instanceId"
        />
      </div>

      <!-- Dangerous action confirmation workflow (R06) -->
      <div class="flex flex-col gap-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold">高危动作确认流 (R06)</span>
          <t-button size="small" theme="warning" variant="outline" data-testid="copilot-request-dangerous" @click="requestDangerousReset">
            触发高危重置
          </t-button>
        </div>
        <ConfirmCard
          v-if="pendingTicket"
          :ticket="pendingTicket"
          @approve="approveTicket"
          @reject="rejectTicket"
        />
        <div v-if="confirmResult" class="text-xs" data-testid="copilot-confirm-result">{{ confirmResult }}</div>
      </div>
    </div>
  </t-drawer>
</template>

<script setup lang="ts">
import { inject, onMounted, ref } from 'vue';
import type { PluginHost } from '../../plugins/host/plugin-host';
import type { ConfirmationTicket } from '../confirmation';
import { ensureChatEngineLoaded } from '../engine';
import { aiDrawerOpen, aiPresetPrompt } from '../entry';
import AiBlockRenderer from './AiBlockRenderer.vue';
import ConfirmCard from './ConfirmCard.vue';

interface HistoryCardItem {
  key: string;
  blockType: string;
  ownerId: string;
  instanceId: string;
}

const host = inject<PluginHost>('nds-plugin-host');
const ready = ref(false);
const contextPreview = ref('尚未采集');
const historyCards = ref<HistoryCardItem[]>([]);
const pendingTicket = ref<ConfirmationTicket | null>(null);
const pendingInput = ref<unknown>(null);
const confirmResult = ref('');

onMounted(async () => {
  await ensureChatEngineLoaded();
  ready.value = true;
  await refreshContext();
});

async function refreshContext() {
  if (!host) return;
  const res = await host.contextHub.collectContext({ timeoutMs: 300 });
  contextPreview.value = JSON.stringify(res.items, null, 2);
}

function spawnMapCard() {
  const inst = host?.activeMap.get('demo-map');
  if (!inst) return;
  historyCards.value.push({
    key: `card-${Date.now()}`,
    blockType: 'demo-map.card',
    ownerId: inst.pluginId,
    instanceId: inst.instanceId
  });
}

async function requestDangerousReset() {
  if (!host) return;
  confirmResult.value = '';
  const input = { reason: 'operator-requested-reset' };
  const res = await host.actions.requestAiAction('demo-map.resetAll', input, { userId: 'demo-user' });
  if (res.status === 'requires_confirmation') {
    pendingTicket.value = res.ticket;
    pendingInput.value = input;
  }
}

async function approveTicket(ticket: ConfirmationTicket) {
  if (!host) return;
  try {
    const out = await host.actions.confirmAndExecute(ticket.ticketId, {
      userId: 'demo-user',
      action: ticket.action,
      input: pendingInput.value
    });
    confirmResult.value = `CONFIRMED_OK:${JSON.stringify(out)}`;
  } catch (err) {
    confirmResult.value = `CONFIRMED_ERR:${(err as Error).message}`;
  } finally {
    pendingTicket.value = null;
  }
}

function rejectTicket(ticket: ConfirmationTicket) {
  host?.actions.rejectConfirmation(ticket.ticketId);
  pendingTicket.value = null;
  confirmResult.value = 'REJECTED_BY_HUMAN';
}
</script>
