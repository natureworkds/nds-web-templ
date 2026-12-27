# NDS v3 六布局与导航契约

版本 v1.1 · 2026-12-27 · M2-02 补充布局控制器；M2-01：把六布局能力与纯菜单算法移入独立 Shell 包，定稿导航目标类型。

## 1. 一份能力表，三类导航目标

`@nds/shell/layout` 是六种 Admin 布局的唯一能力表；调用者不按六个布局复制菜单。
`@nds/shell/navigation` 提供 `NavItem`、`NavTarget`、`NavigationView`、纯 `sliceMenuTree`、`menuEntries` 与 `routeTargetPath`。不依赖 Vue、Router、Pinia、权限系统、主题或真实后端。这两个入口保持纯；M2-02 的可选 Vue 运行期控制器见 [布局控制器](v3-shell-layout-controller.md)，UI 与实际导航执行在后续阶段迁移。

```ts
import { sliceMenuTree, type NavTree } from '@nds/shell/navigation';

const items: NavTree = [
  {
    key: 'assets',
    label: '管网资产',
    icon: 'layers',
    children: [
      { key: 'detail', label: '资产列表', target: { type: 'route', path: '/assets' } },
      { key: 'gis', label: 'GIS 地图', target: { type: 'iframe', resourceId: 'gis.viewer' } },
      { key: 'help', label: '使用帮助', target: { type: 'external', linkId: 'help.portal', open: 'new-tab' } }
    ]
  }
];

const view = sliceMenuTree(items, 'dual-column', '/assets');
```

分组必须只提供 children（可以为空）；叶子必须只提供一个 target。一级模块的默认进入目标由第一条可导航叶子派生，不把 group 的目标另存。现有无匹配菜单页依旧选择首个可导航叶子作为视觉 fallback；这不代表进行了跳转或权限授权。命名匹配优先于路径精确匹配，之后是最长路径前缀；不改变原默认点击路径，参数路由示例路径仍由宿主提供而非公共包硬编码。

## 2. 导航执行边界

- route：内部绝对应用路径；`routeTargetPath` 只返回有效的内部路由字符串。
- iframe：稳定 resourceId；不是 URL，不直接改变浏览器地址。后续宿主可信注册表提供内部容器路由，负责 sandbox、允许来源、错误/卸载处理。
- external：稳定 linkId 与同页/新页方式；不是 URL。后续宿主负责可信地址解析及 opener 隔离。
- `isNavTarget` 仅验证结构、安全形状，不能确认真实资源 ID 是否存在，更不能判断用户有无权限；实际宿主仍负责验证已注册 ID、合法目标与路由 guard。
- M2-01 现有 NDS 导航仅执行内部 route；iframe/external 在纯契约与单测/类型测试中验证，不引入虚构后端或对任意地址打开的行为。M2-03/05 执行真实容器/外链并回归，M4 接实际权限数据。

## 3. 如何复验

从根仓运行 `pnpm typecheck`、`pnpm test:shell:pack`（实际 tarball 安装至空 Node 工程，ES2022 无 DOM，正反类型验证）、`node --import tsx --test tests/unit/layout-slicer*.test.ts`（与原 G1 264 个切片及 4 个菜单树 SHA 对照）。真实六布局、菜单搜索、插件、参数路由、独立产品图与生成工程仍运行产品回归。操作的详细日志见对应阶段报告；本指南是公共契约说明，不是生产权限验收报告。
