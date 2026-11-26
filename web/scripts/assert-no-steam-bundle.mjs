/** Fail the production web build if the shipped bundle names the desktop store adapter. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const STEAM_BUNDLE_MARKERS=Object.freeze([
 'steamworks','greenworks','steamadapter','createdesktopplatform',
 'isteamuser','isteamfriends','isteamuserstats','getauthsessionticket','getauthticketforwebapi',
 'steam_api','steam_appid','steamapi_','vite_primalbound_platform',
 'pb_milestone_','pb_chronicle_','pb_collection_','src/platform/'
]);

const TEXT=/\.(js|mjs|css|html|json|map|txt)$/i;

function walk(dir){
 if(!fs.existsSync(dir))return [];
 const out=[];
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  if(entry.name==='node_modules')continue;
  const full=path.join(dir,entry.name);
  if(entry.isDirectory())out.push(...walk(full));
  else if(TEXT.test(entry.name))out.push(full);
 }
 return out;
}

export function findSteamMarkers(root){
 const hits=[];
 for(const file of walk(root)){
  const text=fs.readFileSync(file,'utf8').toLowerCase();
  for(const marker of STEAM_BUNDLE_MARKERS){
   if(text.includes(marker))hits.push({file:path.relative(root,file).split(path.sep).join('/'),marker});
  }
 }
 return hits;
}

const invoked=process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url);
if(invoked){
 const root=path.resolve('dist');
 if(!fs.existsSync(path.join(root,'build-manifest.json'))){
  console.error('Production bundle is missing dist/build-manifest.json');
  process.exit(1);
 }
 const hits=findSteamMarkers(root);
 if(hits.length){
  for(const hit of hits)console.error(`Steam reference in production bundle: ${hit.file} contains ${hit.marker}`);
  process.exit(1);
 }
 console.log('Production bundle contains no Steam integration references.');
}
