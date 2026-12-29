import path from 'node:path';
const appKeys = {'dir':'targetDir','name':'name','app-id':'appId','plugin-id':'pluginId','plugin-version':'pluginVersion','base-path':'basePath','product-kind':'productKind','candidate-dir':'candidateDir'};
const pluginKeys = {'dir':'targetDir','id':'id','version':'version','title':'title','candidate-dir':'candidateDir','sdk-spec':'sdkSpec'};
export function parseV3Options(args,kind){
  const mapping=kind==='app'?appKeys:pluginKeys, result={};
  for(let i=0;i<args.length;i++){
    const arg=args[i];
    if(arg==='--help'||arg==='-h')return {help:true};
    if(arg==='--legacy-candidate'){if(result.legacyCandidate)throw new Error('Repeated --legacy-candidate');result.legacyCandidate=true;continue;}
    if(!arg.startsWith('--')){
      if(result.targetDir)throw new Error('Only one output directory is allowed');
      result.targetDir=path.resolve(arg);continue;
    }
    const [key,...rest]=arg.slice(2).split('=');
    const field=mapping[key];
    if(!field)throw new Error('Unsupported v3 option: --'+key);
    const value=rest.length?rest.join('='):args[++i];
    if(!value||value.startsWith('--')||Object.hasOwn(result,field))throw new Error('Missing or repeated option: --'+key);
    result[field]=value;
  }
  if(!result.targetDir)throw new Error('An output directory is required');
  return result;
}
export const appHelp='Create NDS v3 TDesign app: <new-directory> --name <name> --candidate-dir <verified-directory> [--app-id <stable-id>] [--plugin-id <id>] [--plugin-version <exact>] [--base-path /portal/] [--product-kind hybrid|admin|screen] [--legacy-candidate]';
export const pluginHelp='Create NDS v3 plugin: <new-directory> --id <slug> --candidate-dir <verified-directory> [--version <exact>] [--title <text>] [--legacy-candidate]';

export function isExactVersion(value) {
  if(typeof value!=='string')return false;
  const match=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/.exec(value);
  return Boolean(match && (!match[4]||match[4].split('.').every(part=>!/^\d+$/.test(part)||part==='0'||!part.startsWith('0'))));
}
