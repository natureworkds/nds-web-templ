interface ParsedSemver {
  major: number;
  minor: number;
  patch: number;
  prerelease: string;
}

const SEMVER_RE = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/u;

export function parseSemver(raw: string): ParsedSemver | null {
  const m = SEMVER_RE.exec(raw.trim());
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4] ?? ''
  };
}

export function compareSemver(a: ParsedSemver, b: ParsedSemver): number {
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  if (a.patch !== b.patch) return a.patch - b.patch;
  if (a.prerelease === b.prerelease) return 0;
  if (!a.prerelease) return 1;
  if (!b.prerelease) return -1;
  return a.prerelease.localeCompare(b.prerelease);
}

function matchSingleComparator(ver: ParsedSemver, comp: string): boolean {
  const token = comp.trim();
  if (!token || token === '*') return true;

  if (token.startsWith('^')) {
    const base = parseSemver(token.slice(1));
    if (!base) return false;
    if (compareSemver(ver, base) < 0) return false;
    if (base.major > 0) return ver.major === base.major;
    if (base.minor > 0) return ver.major === 0 && ver.minor === base.minor;
    return ver.major === 0 && ver.minor === 0 && ver.patch === base.patch;
  }

  if (token.startsWith('~')) {
    const base = parseSemver(token.slice(1));
    if (!base) return false;
    return compareSemver(ver, base) >= 0 && ver.major === base.major && ver.minor === base.minor;
  }

  const opMatch = /^(>=|<=|>|<|=)?\s*(.+)$/u.exec(token);
  if (!opMatch) return false;
  const op = opMatch[1] || '=';
  const base = parseSemver(opMatch[2]);
  if (!base) return false;
  const cmp = compareSemver(ver, base);
  if (op === '>=') return cmp >= 0;
  if (op === '<=') return cmp <= 0;
  if (op === '>') return cmp > 0;
  if (op === '<') return cmp < 0;
  return cmp === 0;
}

/** 校验 version 是否满足 SemVer 范围表达式（支持 ^、~、>=、<=、>、<、=、空格与 ||） */
export function satisfiesSemver(version: string, range: string): boolean {
  const parsed = parseSemver(version);
  if (!parsed) return false;
  const branches = range.split('||').map(s => s.trim()).filter(Boolean);
  if (branches.length === 0) return false;
  return branches.some(branch => {
    const parts = branch.split(/\s+/u).filter(Boolean);
    return parts.every(part => matchSingleComparator(parsed, part));
  });
}
