import type { VNodeChild } from 'vue';

export interface Column {
  key?: string;
  title?: string | (() => VNodeChild);
  width?: number;
  type?: string;
  render?: (row: Record<string, unknown>, index: number) => VNodeChild;
}
