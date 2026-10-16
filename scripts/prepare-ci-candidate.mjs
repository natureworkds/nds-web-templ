import { readFile, writeFile } from 'node:fs/promises';
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const dependency = pkg.dependencies['quasar-app-extension-nds-request-api'];
const candidate = dependency.startsWith('file:');
if (candidate && !/^[0-9a-f]{40}$/i.test(process.env.NDS_REQUEST_AE_REF ?? ''))
  throw new Error(
    'Candidate CI requires repository variable NDS_REQUEST_AE_REF = reviewed full AE commit SHA; registry mode needs no sibling checkout'
  );
await writeFile(process.env.GITHUB_OUTPUT, 'candidate=' + candidate + '\n', { flag: 'a' });
