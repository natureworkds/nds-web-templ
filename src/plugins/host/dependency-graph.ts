export interface DependencyNode {
  id: string;
  requires?: Record<string, string>;
  optionalRequires?: Record<string, string>;
}

export interface DependencyResolution<T extends DependencyNode> {
  ordered: T[];
  degradedWarnings: string[];
}

/**
 * R22: 基于 Kahn 算法进行拓扑排序与防环校验。
 * - 缺失 requires（必需依赖）或存在循环依赖时抛出错误原子拒绝；
 * - 缺失 optionalRequires（可选依赖）记录降级提示但不阻断安装。
 */
export function resolvePluginOrder<T extends DependencyNode>(
  items: readonly T[],
  alreadyActiveIds: ReadonlySet<string> = new Set()
): DependencyResolution<T> {
  const byId = new Map<string, T>();
  for (const item of items) {
    if (byId.has(item.id)) throw new Error(`Duplicate plugin id in batch: "${item.id}"`);
    byId.set(item.id, item);
  }

  const inDegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();
  const degradedWarnings: string[] = [];

  for (const item of items) {
    inDegree.set(item.id, 0);
    dependents.set(item.id, []);
  }

  for (const item of items) {
    for (const depId of Object.keys(item.requires ?? {})) {
      if (depId === item.id) {
        throw new Error(`Circular plugin dependency detected: "${item.id}" requires itself`);
      }
      if (byId.has(depId)) {
        inDegree.set(item.id, (inDegree.get(item.id) ?? 0) + 1);
        dependents.get(depId)!.push(item.id);
      } else if (!alreadyActiveIds.has(depId)) {
        throw new Error(`Missing required plugin dependency "${depId}" for "${item.id}"`);
      }
    }

    for (const optId of Object.keys(item.optionalRequires ?? {})) {
      if (byId.has(optId)) {
        inDegree.set(item.id, (inDegree.get(item.id) ?? 0) + 1);
        dependents.get(optId)!.push(item.id);
      } else if (!alreadyActiveIds.has(optId)) {
        degradedWarnings.push(`Plugin "${item.id}" degraded: optional dependency "${optId}" not installed`);
      }
    }
  }

  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const ordered: T[] = [];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    ordered.push(byId.get(cur)!);
    for (const next of dependents.get(cur) ?? []) {
      const nextDeg = (inDegree.get(next) ?? 1) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }

  if (ordered.length !== items.length) {
    const cycleNodes = items.filter(i => !ordered.includes(i)).map(i => i.id);
    throw new Error(`Circular plugin dependency detected involving: [${cycleNodes.join(', ')}]`);
  }

  return { ordered, degradedWarnings };
}
