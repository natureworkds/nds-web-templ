import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export function appDescriptor({name, appId, pluginId = appId + '-business', pluginVersion, productKind}) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(pluginId) || ['demo-map','demo-dispatch','dashboard','workspace','screen','_nds'].includes(pluginId))
    throw new Error('Invalid or reserved plugin id');
  return {schemaVersion:1,appId,pluginId,version:pluginVersion,title:name,namespace:pluginId,
    mountPrefix:'/'+pluginId, routeShell:productKind==='screen'?'screen':'admin',
    shells:productKind==='hybrid'?['admin','screen']:[productKind],service:'api'};
}
async function rewrite(file,before,after){
  const text=await readFile(file,'utf8');
  if(!text.includes(before))throw new Error('Template entry changed: '+file);
  await writeFile(file,text.replace(before,after));
}
export async function writeAppBusiness(root,descriptor){
  const config=path.join(root,'config','nds-app.json');
  await writeFile(config,JSON.stringify(descriptor,null,2)+'\n');
  const feature=path.join(root,'src','features','generated-business');
  await mkdir(feature,{recursive:true});
  await writeFile(path.join(feature,'index.ts'),`import { defineComponent, h } from 'vue';
import { z } from 'zod';
import { defineNdsPlugin, type ShellType } from '@nds/plugin-sdk';
import descriptor from '../../../config/nds-app.json';
import './style.css';

const output = z.object({ pong: z.string(), owner: z.string() });
const echo = z.object({ echo: z.string() });
const View = defineComponent({
  name: 'GeneratedBusinessView',
  setup: () => () => h('section', {
    class: 'nds-card generated-business',
    'data-testid': descriptor.pluginId + '-view',
    style: { color: 'var(--td-text-color-primary)', background: 'var(--td-bg-color-container)' }
  }, [h('h2', descriptor.title), h('p', descriptor.pluginId + '@' + descriptor.version)])
});

export const generatedBusinessPlugin = defineNdsPlugin({
  id: descriptor.pluginId, version: descriptor.version,
  shells: descriptor.shells as ShellType[], mountPrefix: descriptor.mountPrefix,
  routes: [{ path: 'view', name: descriptor.namespace + '.view', component: View,
    meta: { title: descriptor.title, icon: 'map', shell: descriptor.routeShell as ShellType } }],
  actions: [
    { name: descriptor.namespace + '.ping', description: 'Business health probe', risk: 'read',
      allowedCallers: ['user','plugin','ai'], inputSchema: echo, outputSchema: output,
      handler(input) { return {pong: echo.parse(input).echo, owner: descriptor.pluginId}; } },
    { name: descriptor.namespace + '.probeApi', description: 'Read the host-owned logical API', risk: 'read',
      allowedCallers: ['user','plugin'], inputSchema: z.object({}), outputSchema: z.unknown(),
      async handler(_input, ctx) {
        const client=ctx.getRequestClient(descriptor.service) as {get(path:string):Promise<unknown>};
        return client.get('/echo');
      } },
    { name: descriptor.namespace + '.peerPing', description: 'Read a peer business action through host dispatcher', risk: 'read',
      allowedCallers: ['user','plugin'], inputSchema: z.object({target:z.string().regex(/^[a-z0-9][a-z0-9-]*$/), echo:z.string()}), outputSchema: output,
      async handler(input,ctx) {
        const peer=input as {target:string,echo:string};
        return ctx.actions.dispatchDynamic(peer.target + '.ping',{echo:peer.echo},output);
      } }
  ]
});
`);
  await writeFile(path.join(feature,'style.css'),'.generated-business { border: 1px solid var(--td-component-stroke); padding: var(--td-comp-paddingLR-m); border-radius: var(--td-radius-medium); }\n');
  await writeFile(path.join(root,'src','plugin-export.ts'),"export { generatedBusinessPlugin as default } from './features/generated-business';\n");
  await rewrite(path.join(root,'src','plugins','registry.ts'),
    'export const staticPlugins: NdsPlugin[] = [demoDispatchPlugin, demoMapPlugin];',
    "import { generatedBusinessPlugin } from '../features/generated-business';\nexport const staticPlugins: NdsPlugin[] = [demoDispatchPlugin, demoMapPlugin, generatedBusinessPlugin];");
  // The build and emitter use the same descriptor, never independent environment overrides.
  const build=path.join(root,'build','vite.plugin.config.ts');
  await rewrite(build,"import { fileURLToPath } from 'node:url';","import { fileURLToPath } from 'node:url';\nimport { readFileSync } from 'node:fs';");
  await rewrite(build,"const pluginId = process.env.NDS_PLUGIN_ID || 'demo-map';\nconst pluginVersion = process.env.NDS_PLUGIN_VERSION || '3.0.0';",
    "const descriptor = JSON.parse(readFileSync(path.resolve(rootDir, 'config/nds-app.json'), 'utf8'));\nconst pluginId = descriptor.pluginId;\nconst pluginVersion = descriptor.version;\nif ((process.env.NDS_PLUGIN_ID && process.env.NDS_PLUGIN_ID !== pluginId) || (process.env.NDS_PLUGIN_VERSION && process.env.NDS_PLUGIN_VERSION !== pluginVersion)) throw new Error('Plugin identity must match config/nds-app.json');");
  const emitter=path.join(root,'build','scripts','emit-plugin-manifest.mjs');
  await rewrite(emitter,"const pluginId = process.env.NDS_PLUGIN_ID || 'demo-map';\nconst pluginVersion = process.env.NDS_PLUGIN_VERSION || '3.0.0';\nconst rawBase = process.env.NDS_PLUGIN_BASE || 'http://127.0.0.1:19541/';",
    "const descriptor = JSON.parse(await readFile(new URL('../../config/nds-app.json', import.meta.url), 'utf8'));\nconst pluginId = descriptor.pluginId;\nconst pluginVersion = descriptor.version;\nconst rawBase = process.env.NDS_PLUGIN_BASE || './';");
  await rewrite(emitter,"requiredHostCapabilities: ['canvas-webgl'],\n  shells: ['admin', 'screen'],","requiredHostCapabilities: [],\n  shells: descriptor.shells,");
  await rewrite(path.join(root,'build','plugins','federation.ts'),"name: 'nds_web_templ_host',","name: "+JSON.stringify('nds_'+descriptor.appId.replace(/-/g,'_')+'_host')+",");
}
