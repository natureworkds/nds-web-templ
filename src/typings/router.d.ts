import 'vue-router';
import type { ShellType } from '@nds/plugin-sdk';

declare module 'vue-router' {
  interface RouteMeta {
    title?: string;
    shell?: ShellType;
    shellId?: string;
    menuGroups?: readonly { key: string; label: string; icon?: string }[];
    icon?: string;
    hidden?: boolean;
    permissions?: string[];
    ai?: {
      summary?: string;
      defaultActions?: string[];
    };
  }
}
