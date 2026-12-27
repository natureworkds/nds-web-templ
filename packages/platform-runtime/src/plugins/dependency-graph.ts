import { satisfiesSemver } from './semver.js';

export interface DependencyNode {
  id: string;
  version?: string;
  requires?: Record<string, string>;
  optionalRequires?: Record<string, string>;
}

export interface DependencyResolution<T extends DependencyNode> {
  ordered: T[];
  degradedWarnings: string[];
}

/**
 * R22: 基于 Kahn 算法进行拓扑排序、防环及真实 SemVer 版本范围校验。
 * - 缺失 requires、版本范围不满足或存在循环依赖时抛出错误原子拒绝；
 * - 缺失 optionalRequires 或其版本不满足时记录降级告警但不阻断安装。
 */
export function resolvePluginOrder<T extends DependencyNode>(
  items: readonly T[],
  activeVersions: ReadonlyMap<string, string> = new Map()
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
    for (const [depId, range] of Object.entries(item.requires ?? {})) {
      if (depId === item.id) {
        throw new Error(`Circular plugin dependency detected: "${item.id}" requires itself`);
      }
      const inBatch = byId.get(depId);
      if (inBatch) {
        if (inBatch.version && !satisfiesSemver(inBatch.version, range)) {
          throw new Error(
            `Incompatible required dependency "${depId}@${inBatch.version}" for "${item.id}" (requires ${range})`
          );
        }
        inDegree.set(item.id, (inDegree.get(item.id) ?? 0) + 1);
        dependents.get(depId)!.push(item.id);
      } else if (activeVersions.has(depId)) {
        const activeVer = activeVersions.get(depId)!;
        if (!satisfiesSemver(activeVer, range)) {
          throw new Error(
            `Incompatible required dependency "${depId}@${activeVer}" for "${item.id}" (requires ${range})`
          );
        }
      } else {
        throw new Error(`Missing required plugin dependency "${depId}" for "${item.id}"`);
      }
    }

    for (const [optId, range] of Object.entries(item.optionalRequires ?? {})) {
      const inBatch = byId.get(optId);
      if (inBatch) {
        if (inBatch.version && !satisfiesSemver(inBatch.version, range)) {
          degradedWarnings.push(
            `Plugin "${item.id}" degraded: optional dependency "${optId}@${inBatch.version}" does not satisfy ${range}`
          );
        } else {
          inDegree.set(item.id, (inDegree.get(item.id) ?? 0) + 1);
          dependents.get(optId)!.push(item.id);
        }
      } else if (activeVersions.has(optId)) {
        const activeVer = activeVersions.get(optId)!;
        if (!satisfiesSemver(activeVer, range)) {
          degradedWarnings.push(
            `Plugin "${item.id}" degraded: optional dependency "${optId}@${activeVer}" does not satisfy ${range}`
          );
        }
      } else {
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

/** Validate transitive cycles including already active plugins when a new version
 * replaces one node. Existing intentionally unloaded dependencies do not block unrelated installs. */
export function assertAcyclicActiveGraph(proposed: readonly DependencyNode[], active: readonly DependencyNode[]): void {
  const nodes = new Map(active.map(item => [item.id, item]));
  const replacements = new Set<string>();
  for (const item of proposed) {
    if (replacements.has(item.id)) throw new Error(`Duplicate plugin id in batch: "${item.id}"`);
    replacements.add(item.id);
    nodes.set(item.id, item);
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  function visit(id: string) {
    if (visiting.has(id)) throw new Error(`Circular active plugin dependency detected: "${id}"`);
    if (visited.has(id)) return;
    visiting.add(id);
    const item = nodes.get(id)!;
    for (const [dep, range] of Object.entries(item.requires ?? {})) {
      const target = nodes.get(dep);
      if (!target) continue;
      if (replacements.has(dep) && target.version && !satisfiesSemver(target.version, range)) {
        throw new Error(`Incompatible required dependency "${dep}@${target.version}" for active plugin "${id}" (requires ${range})`);
      }
      visit(dep);
    }
    for (const [dep, range] of Object.entries(item.optionalRequires ?? {})) {
      const target = nodes.get(dep);
      if (target?.version && satisfiesSemver(target.version, range)) visit(dep);
    }
    visiting.delete(id);
    visited.add(id);
  }
  for (const id of nodes.keys()) visit(id);
}
