import { aiEngineInitialized } from './entry';
import { getM0RuntimeConfig } from '../config/runtime';

export interface AiStreamCallbacks {
  onChunk: (text: string) => void;
  onDone: () => void;
  onError: (message: string) => void;
}

let chatModulePromise: Promise<typeof import('@tdesign-vue-next/chat')> | null = null;

/** Lazily loads @tdesign-vue-next/chat only when user opens AI assistant (R10) */
export async function ensureChatEngineLoaded() {
  if (!chatModulePromise) {
    chatModulePromise = import('@tdesign-vue-next/chat');
  }
  const mod = await chatModulePromise;
  aiEngineInitialized.value = true;
  return mod;
}

/**
 * Isolated SSE transport adapter wrapping Mock/AG-UI SSE stream.
 * Circuit-breaks errors cleanly so Host C UI is never blocked (R10).
 */
export function createM0ChatTransport() {
  let activeController: AbortController | null = null;

  async function sendPrompt(prompt: string, mode: 'normal' | 'slow' | 'fail', cb: AiStreamCallbacks) {
    activeController?.abort();
    const controller = new AbortController();
    activeController = controller;

    try {
      await ensureChatEngineLoaded();
      const { aiSseBase } = getM0RuntimeConfig();
      const url = `${aiSseBase}/sse/chat?mode=${encodeURIComponent(mode)}&prompt=${encodeURIComponent(prompt)}`;
      const res = await fetch(url, { signal: controller.signal });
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
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim();
            if (data === '[DONE]') {
              cb.onDone();
              return;
            }
            const parsed = JSON.parse(data) as { delta?: string };
            if (parsed.delta) cb.onChunk(parsed.delta);
          }
        }
      }
      cb.onDone();
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        cb.onError('STREAM_ABORTED');
      } else {
        cb.onError(`AI 服务熔断降级：${(err as Error).message}`);
      }
    } finally {
      if (activeController === controller) activeController = null;
    }
  }

  function abort() {
    activeController?.abort();
    activeController = null;
  }

  return { sendPrompt, abort };
}
