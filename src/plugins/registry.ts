import type { NdsPlugin } from '@nds/plugin-sdk';
import { demoDispatchPlugin } from '../features/demo-dispatch';
import { demoMapPlugin } from '../features/demo-map';

/**
 * 构建期预装静态插件清单：
 * 故意按 [demoDispatchPlugin, demoMapPlugin] 逆序声明，验证 installBatch 拓扑排序自动先装 demo-map。
 */
export const staticPlugins: NdsPlugin[] = [demoDispatchPlugin, demoMapPlugin];
