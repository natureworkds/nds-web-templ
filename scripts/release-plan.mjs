import { mkdtempSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { publicPackages, readJson, sh, validatePlan } from './release-policy.mjs';

export function releasePlan(root) {
  const temp = mkdtempSync(join(tmpdir(), 'nds-release-plan-'));
  try {
    const output = join(temp, 'plan.json');
    sh(root, 'pnpm', ['exec', 'changeset', 'status', '--allow-no-changes', '--output', output]);
    if (!existsSync(output)) {
      const pending = readdirSync(join(root, '.changeset')).filter(name => name.endsWith('.md') && name !== 'README.md');
      if (pending.length || existsSync(join(root, '.changeset/pre.json'))) throw new Error('Changesets did not produce a plan for pending files');
      return { changesets: [], releases: [] };
    }
    return validatePlan(readJson(output), publicPackages(root));
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

if (import.meta.url === new URL(process.argv[1], 'file:').href) {
  console.log(JSON.stringify(releasePlan(process.cwd()), null, 2));
}
