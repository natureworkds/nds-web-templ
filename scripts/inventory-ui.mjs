import { parse } from '@vue/compiler-sfc';
import { baseParse, NodeTypes } from '@vue/compiler-dom';
import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const inventory = {};
async function scan(directory) {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, item.name);
    if (item.isDirectory()) await scan(file);
    else if (file.endsWith('.vue') && !file.includes(path.sep + 'ui-libs' + path.sep)) {
      const source = await readFile(file, 'utf8');
      const template = parse(source).descriptor.template;
      if (template) visit(baseParse(template.content), file);
    }
  }
}
function visit(node, file) {
  if (node.type === NodeTypes.ELEMENT && /^(N[A-Z]|UiProvider$)/u.test(node.tag)) {
    const entry = (inventory[node.tag] ??= { calls: [], props: new Set(), emits: new Set(), slots: new Set() });
    const line = node.loc.start.line;
    entry.calls.push({ file: path.relative(root, file).replaceAll('\\', '/'), templateLine: line });
    for (const prop of node.props) {
      if (prop.type === NodeTypes.ATTRIBUTE) entry.props.add(prop.name);
      else if (prop.name === 'on') entry.emits.add(prop.arg?.content ?? '(dynamic)');
      else if (prop.name === 'model') {
        const key = prop.arg?.content ?? 'modelValue';
        entry.props.add(key);
        entry.emits.add('update:' + key);
      } else if (prop.name === 'bind') entry.props.add(prop.arg?.content ?? '(spread)');
    }
    for (const child of node.children) {
      if (child.type !== NodeTypes.ELEMENT) continue;
      for (const prop of child.props)
        if (prop.type === NodeTypes.DIRECTIVE && prop.name === 'slot') entry.slots.add(prop.arg?.content ?? 'default');
    }
    if (node.children.some(child => child.type !== NodeTypes.COMMENT)) entry.slots.add('default');
  }
  if ('children' in node) for (const child of node.children) visit(child, file);
}
await scan(path.join(root, 'src'));
const result = Object.fromEntries(
  Object.entries(inventory)
    .sort()
    .map(([name, value]) => [
      name,
      {
        ...value,
        props: [...value.props].sort(),
        emits: [...value.emits].sort(),
        slots: [...value.slots].sort()
      }
    ])
);
await mkdir('docs/verification', { recursive: true });
await writeFile('docs/verification/ui-usage.json', JSON.stringify(result, null, 2) + '\n');
console.log(
  'UI inventory:',
  Object.keys(result).length,
  'tags,',
  Object.values(result).reduce((n, item) => n + item.calls.length, 0),
  'calls'
);
for (const [name, value] of Object.entries(result))
  console.log(name, JSON.stringify({ props: value.props, emits: value.emits, slots: value.slots }));
