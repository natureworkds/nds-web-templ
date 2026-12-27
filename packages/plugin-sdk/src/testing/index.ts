import { computed, ref, type App } from 'vue';
import type { Pinia } from 'pinia';
import type { AiContextProvider, NdsPluginContext, ShellType } from '../types.js';

export interface MockPluginContextOptions {
  instanceId?: string;
  shell?: ShellType;
  themeMode?: 'light' | 'dark';
  assetsBase?: string;
  services?: Record<string, unknown>;
  onDispatch?: (name: string, input: unknown) => Promise<unknown> | unknown;
  onOpenAssistant?: (presetPrompt?: string) => void;
}

export interface MockPluginContextHandle {
  ctx: NdsPluginContext;
  disposers: Array<() => void>;
  providers: AiContextProvider[];
  disposeAll: () => void;
}

export function createMockPluginContext(options: MockPluginContextOptions = {}): MockPluginContextHandle {
  const shellRef = ref<ShellType>(options.shell ?? 'admin');
  const themeRef = ref<'light' | 'dark'>(options.themeMode ?? 'light');
  const listeners = new Map<string, Set<(payload: unknown) => void>>();
  const disposers: Array<() => void> = [];
  const providers: AiContextProvider[] = [];

  const ctx: NdsPluginContext = {
    instanceId: options.instanceId ?? 'mock-plugin#1.0.0#test',
    app: {} as App,
    pinia: {} as Pinia,
    assetsBase: options.assetsBase,
    shell: {
      current: computed(() => shellRef.value),
      themeMode: computed(() => themeRef.value)
    },
    getRequestClient(serviceName: string) {
      return options.services?.[serviceName];
    },
    actions: {
      async dispatch(name, input) {
        if (options.onDispatch) return (await options.onDispatch(String(name), input)) as never;
        throw new Error(`No mock handler registered for action: ${String(name)}`);
      },
      async dispatchDynamic(name, input, outputSchema) {
        const raw = options.onDispatch ? await options.onDispatch(name, input) : undefined;
        return outputSchema.parse(raw);
      }
    },
    events: {
      emit(event, payload) {
        listeners.get(event)?.forEach(fn => fn(payload));
      },
      on(event, handler) {
        const set = listeners.get(event) ?? new Set();
        set.add(handler);
        listeners.set(event, set);
        const off = () => set.delete(handler);
        disposers.push(off);
        return off;
      }
    },
    ai: {
      openAssistant(presetPrompt) {
        options.onOpenAssistant?.(presetPrompt);
      },
      provideContext(provider) {
        providers.push(provider);
      }
    },
    onDispose(cleanup) {
      disposers.push(cleanup);
    }
  };

  return {
    ctx,
    disposers,
    providers,
    disposeAll() {
      for (let i = disposers.length - 1; i >= 0; i -= 1) disposers[i]();
      disposers.length = 0;
    }
  };
}
