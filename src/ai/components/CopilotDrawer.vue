<template>
  <t-drawer
    :key="isScreenShell ? 'copilot-screen' : 'copilot-admin'"
    v-model:visible="aiDrawerOpen"
    :attach="drawerAttach"
    header="NDS 3.0 AI 助手"
    size="480px"
  >
    <div class="flex flex-col gap-3" data-testid="copilot-drawer">
      <div class="flex items-center justify-between">
        <t-tag theme="primary" variant="light" data-testid="copilot-status">
          {{ ready ? 'ChatEngine 已按需就绪' : '正在按需加载 @tdesign-vue-next/chat...' }}
        </t-tag>
        <span class="text-xs text-[var(--td-text-color-secondary)]" data-testid="copilot-user-id">
          用户：{{ authStore.userId }}
        </span>
      </div>

      <!-- Real SSE Session Transport (R10/R19) -->
      <div v-if="authStore.mode==='demo'" class="nds-card flex flex-col gap-2">
        <div class="flex flex-wrap gap-1.5">
          <t-button size="small" theme="primary" data-testid="copilot-send-chat" @click="sendChat('normal')">
            发起会话 + 工具调用
          </t-button>
          <t-button size="small" variant="outline" data-testid="copilot-send-slow" @click="sendChat('slow')">
            慢流测试
          </t-button>
          <t-button size="small" theme="warning" variant="outline" data-testid="copilot-abort-chat" @click="abortChat">
            取消流
          </t-button>
          <t-button size="small" theme="danger" variant="outline" data-testid="copilot-send-fail" @click="sendChat('fail')">
            500 故障
          </t-button>
        </div>
        <div class="text-xs bg-[var(--td-bg-color-page)] p-2 rounded min-h-10 whitespace-pre-wrap" data-testid="copilot-stream-output">
          {{ streamOutput || '等待会话输入...' }}
        </div>
        <div v-if="streamError" class="text-xs text-[var(--td-error-color)]" data-testid="copilot-stream-error">
          {{ streamError }}
        </div>
      </div>

      <div v-else data-testid="managed-ai-gateway-status">受管 AI 网关未配置</div>
      <!-- ContextHub redacted context preview (R19) -->
      <div class="nds-card flex flex-col gap-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold">ContextHub 白名单脱敏上下文 (R19)</span>
          <t-button size="small" variant="outline" data-testid="copilot-collect-ctx" @click="refreshContext">
            采集上下文
          </t-button>
        </div>
        <pre class="m-0 text-xs overflow-auto max-h-24 bg-[var(--td-bg-color-page)] p-2 rounded" data-testid="copilot-ctx-output">{{ contextPreview }}</pre>
      </div>

      <!-- Generative UI Whitelist Card (R21) -->
      <div class="flex flex-col gap-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold">白名单动态卡片 (Generative UI)</span>
          <t-button size="small" variant="outline" v-if="authStore.canCapability('block:demo-map.card')" data-testid="copilot-spawn-card" @click="spawnMapCard">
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
          <t-button size="small" theme="warning" variant="outline" v-can="'map:admin'" data-testid="copilot-request-dangerous" @click="requestDangerousReset">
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
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import type { PluginHost } from '@nds/platform-runtime';
import { useAuthStore } from '../../stores/auth';
import type { ConfirmationTicket } from '@nds/platform-runtime';
import { createChatTransportAdapter, ensureChatEngineLoaded } from '../engine';
import { aiDrawerOpen, aiPresetPrompt } from '../entry';
import { getScreenPopupRoot } from '@nds/shell/screen';
import AiBlockRenderer from './AiBlockRenderer.vue';
import ConfirmCard from './ConfirmCard.vue';

interface HistoryCardItem {
  key: string;
  blockType: string;
  ownerId: string;
  instanceId: string;
}

const CONTEXT_WHITELIST = ['lng', 'lat', 'accessToken', 'operatorPhone'] as const;

const host = inject<PluginHost>('nds-plugin-host');
const route = useRoute();
const authStore = useAuthStore();
const isScreenShell = computed(() => route.meta.shell === 'screen');
const drawerAttach = () =>
  isScreenShell.value ? getScreenPopupRoot() : document.body;
const ready = ref(false);
const contextPreview = ref('尚未采集');
const streamOutput = ref('');
const streamError = ref('');
const historyCards = ref<HistoryCardItem[]>([]);
const pendingTicket = ref<ConfirmationTicket | null>(null);
const pendingInput = ref<unknown>(null);
const confirmResult = ref('');

let activeTransport: ReturnType<typeof createChatTransportAdapter> | null = null;

function resolveAiEndpoint() {
  const fromQuery = new URLSearchParams(window.location.search).get('aiEndpoint');
  return fromQuery || '/api/ai/chat';
}

onMounted(async () => {
  await ensureChatEngineLoaded();
  ready.value = true;
  await refreshContext();
});

async function refreshContext() {
  if (!host||!authStore.canCapability('ai:open')) return {};
  const epoch=authStore.accessState.epoch;
  try{
    const res = await host.contextHub.collectContext({
      timeoutMs: 300,
      allowedKeys: CONTEXT_WHITELIST
    });
    if(epoch!==authStore.accessState.epoch)return {};
    contextPreview.value = JSON.stringify(res.items, null, 2);
    return res.items;
  }catch{
    if(epoch===authStore.accessState.epoch)contextPreview.value='当前会话上下文不可用';
    return {};
  }
}

async function sendChat(mode: 'normal' | 'slow' | 'fail') {
  if(authStore.mode!=='demo'||!authStore.canCapability('ai:open'))return;
  const epoch=authStore.accessState.epoch;
  activeTransport?.abort();
  streamOutput.value = '';
  streamError.value = '';
  const sanitizedContext = await refreshContext();
  if(epoch!==authStore.accessState.epoch)return;
  activeTransport = createChatTransportAdapter(resolveAiEndpoint());
  await activeTransport.send(
    { prompt: aiPresetPrompt.value || '检查地图态势', mode, context: sanitizedContext },
    {
      onChunk(delta) {
        if(epoch===authStore.accessState.epoch)streamOutput.value += delta;
      },
      onToolCall(toolCall) {
        if(epoch!==authStore.accessState.epoch)return;
        if (toolCall.type === 'spawn_block' && toolCall.blockType === 'demo-map.card') {
          spawnMapCard();
        } else if (toolCall.type === 'request_action' && toolCall.action === 'demo-map.resetAll') {
          void requestDangerousReset();
        }
      },
      onDone() {
        if(epoch===authStore.accessState.epoch)streamOutput.value += '\n[DONE]';
      },
      onError(msg) {
        if(epoch===authStore.accessState.epoch)streamError.value = msg;
      }
    }
  );
}

function revokePending(){
  activeTransport?.abort();
  if(pendingTicket.value)host?.actions.rejectConfirmation(pendingTicket.value.ticketId);
  pendingTicket.value=null;
  pendingInput.value=null;
  contextPreview.value='尚未采集';
  streamOutput.value='';
  streamError.value='';
  confirmResult.value='';
  if(authStore.mode!=='demo')historyCards.value=[];
}
watch(()=>authStore.accessState.epoch,revokePending,{flush:'sync'});
onBeforeUnmount(revokePending);

function abortChat() {
  activeTransport?.abort();
}

function spawnMapCard() {
  const inst = host?.activeMap.get('demo-map');
  if (!inst||!host?.blocks.canAccessBlock('demo-map.card',inst.instanceId)) return;
  historyCards.value.push({
    key: `card-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    blockType: 'demo-map.card',
    ownerId: inst.pluginId,
    instanceId: inst.instanceId
  });
}

async function requestDangerousReset() {
  if (!host||!authStore.can('map:admin')) return;
  confirmResult.value = '';
  const input = { reason: 'operator-requested-reset' };
  const epoch=authStore.accessState.epoch;
  try{
    const res = await host.actions.requestAiAction('demo-map.resetAll', input);
    if(epoch!==authStore.accessState.epoch)return;
    if (res.status === 'requires_confirmation') {
      pendingTicket.value = res.ticket;
      pendingInput.value = input;
    }
  }catch(err){if(epoch===authStore.accessState.epoch)confirmResult.value='BLOCKED:'+String(err);}
}

async function approveTicket(ticket: ConfirmationTicket) {
  if (!host) return;
  try {
    const out = await host.actions.confirmAndExecute(ticket.ticketId, {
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
