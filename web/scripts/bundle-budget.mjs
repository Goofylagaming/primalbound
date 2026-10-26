/** Inspect the actual entry graph, not just the largest file. Do not count lazy screens as startup. */
import fs from 'node:fs';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
const root=path.resolve('dist');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'build-manifest.json'),'utf8'));
const entries=Object.entries(manifest).filter(([,v])=>v.isEntry);
if(entries.length!==1)throw new Error('Expected one browser entry.');
const startup=new Set();
function visit(key){if(startup.has(key))return;const item=manifest[key];if(!item)throw new Error('Missing imported chunk '+key);startup.add(key);for(const key of item.imports||[])visit(key);}
visit(entries[0][0]);
const startupFiles=[...new Set([...startup].map(k=>manifest[k].file))].filter(f=>f.endsWith('.js'));
const total=(files,gzip=false)=>files.reduce((sum,file)=>{if(!/^assets\/[A-Za-z0-9_.-]+\.(js|css)$/.test(file))throw new Error('Unexpected asset path');const data=fs.readFileSync(path.join(root,file));return sum+(gzip?gzipSync(data).length:data.length);},0);
const dynamic=Object.values(manifest).filter(v=>v.isDynamicEntry);
const report={startupJavaScriptBytes:total(startupFiles),startupJavaScriptGzipBytes:total(startupFiles,true),
 startupCssBytes:total([...new Set([...startup].flatMap(k=>manifest[k].css||[]))]),lazyActivityChunks:dynamic.length};
if(report.startupJavaScriptBytes>450000)throw new Error('Startup JavaScript budget exceeded: '+report.startupJavaScriptBytes);
if(report.startupJavaScriptGzipBytes>148000)throw new Error('Compressed startup budget exceeded.');
if(dynamic.length<11)throw new Error('Expected eleven on-demand activity modules.');
for(const screen of ['AccountPanel','SanctuaryPage','CampPage','EquipmentPage','JourneyJournal','FieldContractsPage','HatcheryPage','TrainingGroundsPage']){
 const item=Object.entries(manifest).find(([key])=>key.endsWith('/'+screen+'.jsx'));
 if(!item||startup.has(item[0]))throw new Error(screen+' is no longer an on-demand activity.');
}
const combat=Object.entries(manifest).find(([key])=>key.endsWith('/combatV2.js'));
if(!combat||!combat[1].isDynamicEntry||startup.has(combat[0]))throw new Error('Combat calculations are no longer loaded on demand.');
console.log('BUNDLE BUDGET PASS',JSON.stringify(report));
