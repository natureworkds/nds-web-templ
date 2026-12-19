import type { NdsPluginContext } from '@nds/plugin-sdk';

export const pluginBRuntime: {
  ctx: NdsPluginContext | null;
  onMoved: ((payload: unknown) => void) | null;
} = {
  ctx: null,
  onMoved: null
};
