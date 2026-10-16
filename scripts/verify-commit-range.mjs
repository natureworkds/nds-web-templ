import { spawnSync } from 'node:child_process';
import { validateCommit } from './governance/policy.mjs';
const base = process.argv[2] ?? process.env.COMMIT_BASE_SHA,
  head = process.argv[3] ?? 'HEAD';
if (!/^[0-9a-f]{40}$/i.test(base ?? '')) throw new Error('Provide the verified base commit SHA');
if (head !== 'HEAD' && !/^[0-9a-f]{40}$/i.test(head)) throw new Error('Invalid head SHA');
const result = spawnSync('git', ['log', '--no-merges', '--format=%H%n%B%x00', `${base}..${head}`], {
  encoding: 'utf8',
  shell: false
});
if (result.error) throw result.error;
if (result.status !== 0) throw new Error('Cannot read commit range');
let failures = 0;
for (const commit of result.stdout
  .split('\0')
  .map(value => value.trim())
  .filter(Boolean)) {
  const [sha, ...body] = commit.split('\n');
  for (const error of validateCommit(body.join('\n'))) {
    console.error(sha.slice(0, 12) + ': ' + error);
    failures++;
  }
}
if (failures) process.exitCode = 1;
else console.log('新增非合并提交符合英文类型与中文描述约定；未审查范围外历史。');
