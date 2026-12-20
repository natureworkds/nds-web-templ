import type { NdsPluginContext } from '@nds/plugin-sdk';

export const demoDispatchRuntime: {
  ctx: NdsPluginContext | null;
  onMoved: ((payload: unknown) => void) | null;
} = {
  ctx: null,
  onMoved: null
};
