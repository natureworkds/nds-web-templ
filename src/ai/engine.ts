import { aiEngineInitialized } from './entry';

export interface AiStreamCallbacks {
  onChunk: (delta: string) => void;
  onDone: () => void;
  onError: (message: string) => void;
}

let chatModulePromise: Promise<typeof import('@tdesign-vue-next/chat')> | null = null;

/**
 * 按 ADR-0003 规范由宿主独占懒加载 @tdesign-vue-next/chat，
 * 助手未打开前绝不加载聊天引擎与 Markdown/Mermaid 分块（R10）。
 */
export async function ensureChatEngineLoaded() {
  if (!chatModulePromise) {
    chatModulePromise = import('@tdesign-vue-next/chat');
  }
  const mod = await chatModulePromise;
  aiEngineInitialized.value = true;
  return mod;
}

export function createChatTransportAdapter(endpoint: string) {
  let controller: AbortController | null = null;

  async function send(prompt: string, cb: AiStreamCallbacks) {
    controller?.abort();
    const current = new AbortController();
    controller = current;
    try {
      await ensureChatEngineLoaded();
      const res = await fetch(`${endpoint}?prompt=${encodeURIComponent(prompt)}`, {
        signal: current.signal
      });
      if (!res.ok || !res.body) {
        cb.onError(`AI 服务熔断降级：HTTP ${res.status}`);
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6).trim();
          if (payload === '[DONE]') {
            cb.onDone();
            return;
          }
          const parsed = JSON.parse(payload) as { delta?: string };
          if (parsed.delta) cb.onChunk(parsed.delta);
        }
      }
      cb.onDone();
    } catch (err) {
      if ((err as Error).name === 'AbortError') cb.onError('STREAM_ABORTED');
      else cb.onError(`AI 服务熔断降级：${(err as Error).message}`);
    } finally {
      if (controller === current) controller = null;
    }
  }

  return {
    send,
    abort() {
      controller?.abort();
      controller = null;
    }
  };
}
