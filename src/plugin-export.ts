/**
 * App-as-a-Plugin 唯一业务导出入口（R16）：
 * 与宿主静态装配（src/plugins/registry.ts）共享同一个 demoMapPlugin 实例定义，
 * 验证同一业务代码在独立应用、静态组装与远程热插拔三种交付方式下行为一致。
 */
export { demoMapPlugin as default } from './features/demo-map';
