import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { applyOverlay } from '../tools/create/overlay.mjs';
import { parseOptions } from '../tools/create/options.mjs';
import { checkDirectories } from '../scripts/governance/directories.mjs';

test('真实 overlay 输出包含目录说明、规则入口和可执行的目录检查器', async () => {
  const base = path.resolve(tmpdir());
  const target = await mkdtemp(path.join(base, 'nds-directory-overlay-'));
  assert.ok(target.startsWith(base + path.sep));
  try {
    const source = fileURLToPath(new URL('..', import.meta.url));
    const options = parseOptions([target, '--no-install', '--no-git']);
    await applyOverlay(source, options);
    const read = file => readFile(path.join(target, file), 'utf8');
    const policy = JSON.parse(await read('config/directory-policy.json'));
    assert.deepEqual(await checkDirectories(target, policy), []);
    assert.match(await read('AGENTS.md'), /directory-guide\.md/u);
    assert.match(await read('README.md'), /directory-guide\.md/u);
    assert.match(await read('docs/development/directory-guide.md'), /features/u);
    assert.match(await read('scripts/check-governance.mjs'), /checkDirectories/u);
    assert.match(await read('scripts/governance/directories.mjs'), /目录未登记/u);
    const requestGuide = await read('docs/development/request-api-v3.md');
    assert.ok(requestGuide.includes('精确依赖版本为' + options.aeVersion));
    assert.doesNotMatch(requestGuide, /\.\.\/verification\/|26d7861c|bcb193e8/u);
    assert.match(requestGuide, /本工程尚未验收/u);
    assert.doesNotMatch(requestGuide, /verification\/request-api-v3-20261107\.md/u);
    await read('nds-api.config.json');
    await read('.nds-api/baseline/demo/openapi.json');
    const patchGuide = await read('patches/README.md');
    assert.match(patchGuide, /不继承模板仓库的安装、构建或平台验收结论/u);
    assert.doesNotMatch(patchGuide, /本次实际进行了只读核对|acceptance-windows\.json|tools\/create\/overlay/u);
    for (const match of patchGuide.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/gu)) {
      if (/^https?:/u.test(match[1])) continue;
      const linked = path.resolve(target, 'patches', match[1]);
      assert.ok(linked.startsWith(target + path.sep));
      await readFile(linked);
    }
    const runGovernance = () =>
      spawnSync(process.execPath, ['scripts/check-governance.mjs'], { cwd: target, encoding: 'utf8' });
    const valid = runGovernance();
    assert.equal(valid.status, 0, valid.stdout + valid.stderr);
    await mkdir(path.join(target, 'src/services'));
    const invalid = runGovernance();
    assert.equal(invalid.status, 1, invalid.stdout + invalid.stderr);
    assert.match(invalid.stderr, /目录未登记：src\/services/u);
  } finally {
    assert.ok(target.startsWith(base + path.sep));
    await rm(target, { recursive: true, force: true });
  }
});
