import { cp, mkdir, readFile, writeFile, rm, access } from 'node:fs/promises';
import path from 'node:path';
const directories = [
  'src',
  'build',
  'packages',
  'patches',
  'scripts',
  'config',
  'tests',
  'public',
  '.vscode',
  '.nds-api/baseline',
  '.nds-api/reports'
];
const files = [
  '.editorconfig',
  '.gitattributes',
  '.gitignore',
  '.npmrc',
  '.oxfmtrc.json',
  '.oxlintrc.json',
  'eslint.config.js',
  '.env',
  '.env.dev',
  '.env.prod',
  'index.html',
  'tsconfig.json',
  'uno.config.ts',
  'quasar.config.ts',
  'pnpm-workspace.yaml',
  'pnpm-lock.yaml',
  'package.json',
  'LICENSE',
  'AGENTS.md',
  'playwright.config.ts',
  'quasar.extensions.json',
  'nds-api.config.json'
];
async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}
async function write(root, file, text) {
  const target = path.join(root, file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, text);
}
function envValue(source, key, value) {
  const line = key + '=' + JSON.stringify(value);
  return new RegExp('^' + key + '=.*$', 'm').test(source)
    ? source.replace(new RegExp('^' + key + '=.*$', 'm'), () => line)
    : source.trimEnd() + '\n' + line + '\n';
}
function generatedPatchGuide(text) {
  const start = text.indexOf('### 新业务工程怎样继承');
  const installation = text.indexOf('## 4. 日常安装与只读确认');
  const verification = text.indexOf('## 7. 本次核验与证据边界');
  if (start < 0 || installation <= start || verification <= installation)
    throw new Error('Patch guide sections changed; review generated-project documentation');
  return (
    text.slice(0, start) +
    '### 本工程怎样取得补丁\n\n本工程由模板复制了 patches、pnpm-workspace.yaml 与锁文件；补丁由本工程自己的 pnpm 安装应用，不读取模板仓库路径。未执行实际安装时，不能声称补丁已验证。\n\n' +
    text.slice(installation, verification) +
    '## 7. 本工程验证状态\n\n本说明介绍随模板提供的修复机制，不继承模板仓库的安装、构建或平台验收结论。请在本工程执行第 4 节的安装、只读核对与 prepare/build，再记录自己的验证环境与结果。\n'
  );
}
export async function applyOverlay(source, options) {
  const target = options.target;
  for (const stale of ['postcss.config.js', 'env.d.ts']) await rm(path.join(target, stale), { force: true });
  const filter = file =>
    file !== path.join(source, 'tests/generator.test.mjs') &&
    file !== path.join(source, 'tests/directory-overlay.test.mjs') &&
    file !== path.join(source, 'scripts/verify-generator.mjs') &&
    !['run-generator-ci.mjs', 'prepare-ci-candidate.mjs', 'build-ci-candidate.mjs'].some(
      name => file === path.join(source, 'scripts', name)
    ) &&
    !['node_modules', '.git', '.quasar', 'dist', '.workbuddy', 'test-results', 'playwright-report'].includes(
      path.basename(file)
    );
  for (const directory of directories) {
    const owned = path.resolve(target, directory);
    if (!owned.startsWith(target + path.sep)) throw new Error('Overlay path escaped output');
    // Only directories created moments earlier by the official generator are replaced.
    await rm(owned, { recursive: true, force: true });
    await cp(path.join(source, directory), owned, { recursive: true, filter });
  }
  for (const file of files) {
    if (await exists(path.join(source, file))) await cp(path.join(source, file), path.join(target, file));
  }
  await write(
    target,
    'patches/README.md',
    generatedPatchGuide(await readFile(path.join(source, 'patches/README.md'), 'utf8'))
  );
  const packageFile = path.join(target, 'package.json');
  const pkg = JSON.parse(await readFile(packageFile, 'utf8'));
  const originalAuthor = pkg.author;
  if (originalAuthor && !pkg.contributors?.some(person => person.name === originalAuthor.name))
    pkg.contributors = [...(pkg.contributors ?? []), originalAuthor];
  Object.assign(pkg, {
    name: options.name,
    productName: options.product,
    version: '0.1.0',
    private: true,
    description: options.description,
    author: options.author
  });
  delete pkg.homepage;
  delete pkg.bugs;
  delete pkg.website;
  delete pkg.scripts['test:generator'];
  delete pkg.scripts['test:generator:integration'];
  delete pkg.scripts['test:generator:ci'];
  if (options.repository) pkg.repository = { type: 'git', url: options.repository };
  else delete pkg.repository;
  pkg.dependencies['quasar-app-extension-nds-request-api'] = options.aeTarball
    ? 'file:vendor/nds-request-api.tgz'
    : options.aeVersion;
  await write(target, 'package.json', JSON.stringify(pkg, null, 2) + '\n');
  const workspace = await readFile(path.join(target, 'pnpm-workspace.yaml'), 'utf8');
  await write(target, 'pnpm-workspace.yaml', workspace.replace(/^\s*-\s*['"]?tools\/\*['"]?\s*\r?\n/m, ''));
  for (const file of ['.env', '.env.dev', '.env.prod']) {
    let text = await readFile(path.join(target, file), 'utf8');
    if (file === '.env') {
      text = envValue(text, 'VITE_APP_TITLE', options.product);
      text = envValue(text, 'VITE_APP_DESC', options.description);
    }
    text = envValue(text, 'VITE_BASE_URL', options.base);
    if (file === '.env.dev') {
      text = envValue(text, 'VITE_HTTP_PROXY', options.proxyTarget ? 'Y' : 'N');
      if (options.proxyTarget) text = envValue(text, 'VITE_SERVICE_BASE_URL', options.proxyTarget);
    }
    await write(target, file, text);
  }
  await write(
    target,
    'src/ui-libs/default.ts',
    `/** Build-time scaffold choice; UI_LIB may override it. */\nexport const defaultUiLibrary = '${options.ui}' as const;\n`
  );
  await write(target, '.nvmrc', '22.22.2\n');
  await write(target, '.node-version', '22.22.2\n');
  for (const file of [
    'docs/development/v1-handbook.md',
    'docs/development/request-api-v3.md',
    'docs/development/directory-guide.md',
    'docs/verification/ui-usage.json',
    'docs/verification/upstream.json'
  ]) {
    let text = await readFile(path.join(source, file), 'utf8');
    if (file === 'docs/development/request-api-v3.md') {
      const boundary = text.indexOf('## 5. 验证范围');
      if (boundary < 0) throw new Error('Review generated request guide sections');
      text =
        text
          .slice(0, boundary)
          .replaceAll('vendor/nds-request-api-3.0.0-alpha.6.tgz', 'vendor/nds-request-api.tgz')
          .replace(
            '## 1. 先理解两份配置',
            '本页说明模板基线alpha.6；本工程实际版本/SHA以package.json和config/local-artifact.json为准，不继承模板的通过结论。\n\n## 1. 先理解两份配置'
          ) +
        '## 5. 本工程验证状态\n\n本工程尚未验收。请在本工程独立核对归档、类型、双UI构建/浏览器及平台矩阵；模板版本证据不能代替本工程结果。\n';
    }
    await write(target, file, text);
  }
  const policy = await readFile(path.join(source, 'docs/development/agent-governance.md'), 'utf8');
  await write(target, 'docs/development/agent-governance.md', policy);
  await cp(path.join(source, 'docs/development/templates'), path.join(target, 'docs/development/templates'), {
    recursive: true
  });
  await write(
    target,
    '.cursor/rules/00-project.mdc',
    await readFile(path.join(source, 'docs/development/templates/agent-governance/00-project.mdc.template'), 'utf8')
  );
  await write(
    target,
    '.github/workflows/quality.yml',
    await readFile(path.join(source, 'docs/development/templates/quality.yml.template'), 'utf8')
  );
  await write(target, 'config/commit-policy.json', JSON.stringify({ inheritedBase: null }, null, 2) + '\n');
  const exceptionFile = path.join(target, 'config/governance-exceptions.json');
  const exceptions = JSON.parse(await readFile(exceptionFile, 'utf8'));
  if (Object.keys(exceptions.migrationBaseline ?? {}).length)
    throw new Error('Template still depends on historical line-count exceptions');
  delete exceptions.sourceCommit;
  delete exceptions.reviewCondition;
  await write(target, 'config/governance-exceptions.json', JSON.stringify(exceptions, null, 2) + '\n');
  for (const section of ['memory', 'knowledge', 'decisions'])
    await write(target, `docs/${section}/index.md`, `# ${section}\n\n新工程尚无历史记录；按项目约定维护可追溯条目。\n`);
  await write(target, 'docs/memory/error-index.json', JSON.stringify({ schemaVersion: 1, errors: [] }, null, 2) + '\n');
  await write(
    target,
    'docs/tasks/current.md',
    '# 当前任务\n\n固定骨架已生成；请在本工程执行类型、治理、双 UI 和部署验收，不继承模板仓库的通过结论。\n'
  );
  await write(
    target,
    'docs/verification/progress.md',
    '# 验证状态\n\n本工程尚无已记录验收结果。依赖安装成功不等于完整功能通过。\n'
  );
  await write(
    target,
    'config/generated-with.json',
    JSON.stringify(
      {
        createQuasar: '5.0.32',
        appVite: '3.10.2',
        node: '22.22.2',
        pnpm: '10.29.2',
        ui: options.ui,
        base: options.base,
        ae: options.aeTarball ? 'internal-tarball' : options.aeVersion
      },
      null,
      2
    ) + '\n'
  );
  if (options.aeTarball)
    await writeFile(
      path.join(target, '.gitignore'),
      (await readFile(path.join(target, '.gitignore'), 'utf8')) +
        '\n# Internal candidate artifact; never publish as registry default\nvendor/*.tgz\n'
    );
  await write(
    target,
    'README.md',
    `# ${options.product}\n\n${options.description}\n\n由固定 create-quasar 5.0.32 和 NDS overlay 生成。Node 22.22.2、pnpm 10.29.2，app-vite 3.10.2 + 补丁。\n\n${options.aeTarball ? '**内部 tarball 测试模式**：vendor 包不会自动提交。公开前须切换为已验证 registry 版本并重新生成锁文件、完整验收。\n\n' : ''}\`\`\`sh\npnpm install${options.install ? ' --frozen-lockfile' : ''}\npnpm dev\npnpm typecheck\npnpm build\npnpm test:governance\npnpm check:governance\n\`\`\`\n\n默认 UI：${options.ui}；部署 base：${options.base}。浏览器验收先准备 Chrome，再运行 pnpm test:ui:naive / pnpm test:ui:antd。\n\npublic/config.js 为 API 运行时配置；加载/校验失败阻断请求初始化，无业务/认证默认请求。资源 base、路由模式和 UI 库为构建配置。history 模式配置服务器 fallback；config.js 使用重新校验/禁缓存，hash 静态资源可长期缓存。\n\n项目规则见 AGENTS.md；memory/knowledge/task 索引为新工程空白记录。\n\n继承 RuoYi-Plus-Soybean/Soybean Admin 的 MIT 代码，保留 LICENSE 和 package contributors；NDS 为框架改造来源。参考仓库 https://github.com/m-xlsea/ruoyi-plus-soybean 和 https://github.com/natureworkds/nds-web-templ 。\n`
  );
  await writeFile(
    path.join(target, 'README.md'),
    (await readFile(path.join(target, 'README.md'), 'utf8')) +
      '\n开发前先读 [工程目录与业务扩展约定](docs/development/directory-guide.md)，按 pages/features 组织新业务；新增一级目录须登记职责。请求AE见[新手说明](docs/development/request-api-v3.md)，使用src/api静态生成门面。\n'
  );
}
