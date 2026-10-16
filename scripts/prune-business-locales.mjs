import { readFile, writeFile } from 'node:fs/promises';
import ts from 'typescript';

const printer = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed });
const removed = new Set(['page', 'dict', 'menu']);
const routeKeys = new Set(['home', '403', '404', '500', 'iframe-page']);

function nameOf(node) {
  return node.name?.text;
}

for (const file of ['src/locales/langs/zh-cn.ts', 'src/locales/langs/en-us.ts']) {
  const source = ts.createSourceFile(file, await readFile(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const transformed = ts.transform(source, [
    context => node => {
      const visit = child => {
        if (
          ts.isVariableDeclaration(child) &&
          nameOf(child) === 'local' &&
          ts.isObjectLiteralExpression(child.initializer)
        ) {
          const properties = child.initializer.properties
            .filter(prop => !removed.has(nameOf(prop)))
            .map(prop => {
              if (nameOf(prop) !== 'route') return prop;
              return ts.factory.updatePropertyAssignment(
                prop,
                prop.name,
                ts.factory.updateObjectLiteralExpression(
                  prop.initializer,
                  prop.initializer.properties.filter(item => routeKeys.has(nameOf(item)))
                )
              );
            });
          return ts.factory.updateVariableDeclaration(
            child,
            child.name,
            child.exclamationToken,
            child.type,
            ts.factory.updateObjectLiteralExpression(child.initializer, properties)
          );
        }
        return ts.visitEachChild(child, visit, context);
      };
      return ts.visitNode(node, visit);
    }
  ]);
  await writeFile(
    file,
    printer.printFile(transformed.transformed[0]).replaceAll('RuoYi Plus Soybean', 'NDS Web Template')
  );
  transformed.dispose();
}
const file = 'src/typings/app.d.ts';
const source = ts.createSourceFile(file, await readFile(file, 'utf8'), ts.ScriptTarget.Latest, true);
const transformed = ts.transform(source, [
  context => node => {
    const visit = child => {
      if (ts.isTypeAliasDeclaration(child) && child.name.text === 'Schema' && ts.isTypeLiteralNode(child.type)) {
        return ts.factory.updateTypeAliasDeclaration(
          child,
          child.modifiers,
          child.name,
          child.typeParameters,
          ts.factory.updateTypeLiteralNode(
            child.type,
            child.type.members.filter(member => !removed.has(nameOf(member)))
          )
        );
      }
      return ts.visitEachChild(child, visit, context);
    };
    return ts.visitNode(node, visit);
  }
]);
await writeFile(file, printer.printFile(transformed.transformed[0]));
transformed.dispose();
console.log('业务 page/dict/menu 语言与 schema 已移除；route 仅保留 V1 页面。');
