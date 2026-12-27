# NDS v3 Layout Controller 与共享设置

版本 v1.0 · 2026-12-27 · M2-02 抽取独立布局控制器，保持同一宿主设置记录。

## 为什么拆分

M1 已建立主题和布局共用一条设置记录（原 key、schema、账号作用域，Web Locks 和按字段合并）。M2 不应再创建第二个独立持久化 Store：一处保存主题、另一处保存布局最终仍可能覆盖。现在布局默认值与校验归 `@nds/shell/layout` 的 `LayoutSettings`，主题字段继续由宿主和 Theme Runtime 管理；宿主把二者组合为原 `StyleConfig`。原序列化字段及归一化值不变，JSON 字段顺序不作为存储契约。

`@nds/shell/layout-controller` 是可选 Vue 子入口。它接收两个只读偏好 Ref（折叠、一级菜单标题）和 `apply(patch)` 窄方法；所有持久写入都由宿主已有共享 Settings Session 完成。控制器不读取浏览器存储、不知道账号、Pinia、Router、权限或主题 Profile；纯 Layout 与 Navigation 入口仍不载入 Vue。

## 控制器负责哪些状态

- 设置 layout / 宽屏折叠 / rail 标题时，仅发送明确字段 patch；绝不保存完整主题记录。
- 窄屏折叠是临时覆盖，切换断点时复原临时值；宿主显式设置折叠偏好时可通知控制器按原语义应用，存储变化的 reconcile 可保留当前临时覆盖。
- 标签按内部路径去重，保留完整 query/hash；首页由宿主传入并保护不被关闭。标签、rail 宽度、子侧栏空组开关和设置抽屉显示保持运行期状态，永不写入主题配置。
- Vue scope 结束或调用 `dispose` 会停止断点 watcher，清理抽屉和临时覆盖，并拒绝迟到的控制器操作；浏览器媒体查询本身由宿主提供/管理。设置抽屉打开时取消主题草稿等跨域规则仍由宿主协调。Screen mode/session counter 保持已有共享瞬态状态，不复制进 Admin 控制器。

## 独立接入示例

```ts
import { ref, onScopeDispose } from 'vue';
import { createLayoutController } from '@nds/shell/layout-controller';

// 下列 refs 代表宿主已拥有的布局偏好，不是需要另外创建的持久化 Store。
const compact = ref(false);
const railTitle = ref(false);
const narrow = ref(false);
const layout = createLayoutController({
  isSidebarCompact: compact,
  showRailTitle: railTitle,
  async apply(patch) {
    // 生产应用在此调用唯一的 settings adapter，按字段合并 durable record。
    if (patch.isSidebarCompact !== undefined) compact.value = patch.isSidebarCompact;
    if (patch.showRailTitle !== undefined) railTitle.value = patch.showRailTitle;
    return true;
  }
}, { narrowViewport: narrow, home: { path: '/home', title: '首页' } });
onScopeDispose(layout.dispose);
```

示例只有内存 Ref（没有持久化），不能作为生产存储实现。NDS 宿主继续使用同一个 style/ref record、scope、保存事务、Web Locks 以及错误/冲突反馈。旧环境没有 Web Locks，仅承诺单标签范围安全。

## 验收

从根仓执行 `pnpm typecheck`、`pnpm test:shell:pack`、`node --import tsx --test tests/unit/layout-controller.test.ts`。实际 M2-01 基线冻结 14 项组合设置归一化场景，对比所有字段；补宽窄断点、临时覆盖、共享 Ref/字段 patch、标签与首页保护、dispose 正反例。真实多标签事务、六布局、Screen graph、独立包消费与产品回归按阶段报告验证。
