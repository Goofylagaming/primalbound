import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {AUDIT_INVENTORY_POLICIES} from './lib/inventory-policy.mjs';
import {runEarnedProgression} from './lib/earned-progression.mjs';

const usage='node scripts/earned-progression.mjs [--seeds 1..100] [--target 1..10000] [--max-battles 1..100000] [--round-ms 240|450|940] [--inventory keep-all|keep-best-three] [--compare] [--trace] [--output report.json]';
const valueFlags=new Set(['--seeds','--target','--max-battles','--round-ms','--output','--inventory']);
const flags=new Set(['--compare','--trace','--help']),options=new Map();
for(let i=2;i<process.argv.length;i++){
 const flag=process.argv[i];
 if(options.has(flag)||(!valueFlags.has(flag)&&!flags.has(flag)))throw Error(usage);
 if(flags.has(flag)){options.set(flag,true);continue;}
 const value=process.argv[++i];if(!value||value.startsWith('--'))throw Error(usage);
 options.set(flag,value);
}
if(options.has('--help')){console.log(usage);process.exit(0);}
function integer(flag,fallback,min,max){
 const raw=options.get(flag),number=raw===undefined?fallback:Number(raw);
 if(!Number.isInteger(number)||number<min||number>max)throw Error(flag+' is outside its supported integer range.');
 return number;
}
const seeds=integer('--seeds',20,1,100),target=integer('--target',1000,1,10000);
const maxBattles=integer('--max-battles',5000,1,100000),roundMs=integer('--round-ms',940,240,940);
if(![240,450,940].includes(roundMs))throw Error('--round-ms must match a current UI battle cadence.');
const inventoryPolicy=options.get('--inventory')??'keep-best-three';
if(!AUDIT_INVENTORY_POLICIES.includes(inventoryPolicy))throw Error('Unknown --inventory policy');
const repoRoot=fileURLToPath(new URL('../../',import.meta.url));
const sourceRoot=new URL('../src/',import.meta.url);
async function sourceHash(){
 const hash=createHash('sha256');
 async function walk(url,relative=''){
  const entries=(await readdir(url,{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
  for(const entry of entries){const name=relative+entry.name,child=new URL(encodeURIComponent(entry.name)+(entry.isDirectory()?'/':''),url);
   if(entry.isDirectory())await walk(child,name+'/');
   else if(entry.isFile())hash.update(name+'\0').update(await readFile(child)).update('\0');
   else throw Error('Unsupported source entry: '+name);
  }
 }
 await walk(sourceRoot);return hash.digest('hex');
}
async function auditHash(){
 const hash=createHash('sha256');
 for(const name of ['earned-progression.mjs','lib/earned-progression.mjs','lib/inventory-policy.mjs'])hash.update(name+'\0').update(await readFile(new URL(name,import.meta.url))).update('\0');
 return hash.digest('hex');
}
const git=(...args)=>execFileSync('git',args,{cwd:repoRoot,encoding:'utf8'}).trim();
const commit=git('rev-parse','HEAD'),gameplaySourceSha256=await sourceHash(),auditSourceSha256=await auditHash();
const gameplayTrackedDirty=git('status','--porcelain','--untracked-files=no','--','web/src')!=='';
const policies=options.has('--compare')?[
 {id:'gear-5-no-workshop',gearCap:5,campCap:0},
 {id:'gear-10-no-workshop',gearCap:10,campCap:0},
 {id:'gear-10-earned-workshop',gearCap:10,campCap:10},
]:[{id:'gear-10-earned-workshop',gearCap:10,campCap:10}];
const rows=[];
for(const policy of policies)for(let index=0;index<seeds;index++){
 const seed=Math.imul(index+1,0x9e3779b1)>>>0;
 const result=runEarnedProgression({target,maxBattles,roundMs,seed,inventoryPolicy,gearCap:policy.gearCap,campCap:policy.campCap});
 const {actions,...summary}=result;
 rows.push({policy:policy.id,...summary,...(options.has('--trace')?{actions}:{actionCount:actions.length,actionTraceSha256:createHash('sha256').update(JSON.stringify(actions)).digest('hex')})});
}
if(git('rev-parse','HEAD')!==commit||await sourceHash()!==gameplaySourceSha256||await auditHash()!==auditSourceSha256)throw Error('Audit inputs changed while the report was running.');
const summaries=policies.map(policy=>{
 const selected=rows.filter(row=>row.policy===policy.id);
 const range=key=>({min:Math.min(...selected.map(row=>row[key])),max:Math.max(...selected.map(row=>row[key]))});
 return {...policy,cases:selected.length,targetCleared:selected.filter(row=>row.stop==='target-cleared').length,cleared:range('cleared'),attempts:range('attempts'),losses:range('losses'),stops:Object.fromEntries([...new Set(selected.map(row=>row.stop))].map(stop=>[stop,selected.filter(row=>row.stop===stop).length]))};
});
const report={kind:'earned-starter-progression-review',source:{commit,gameplayTrackedDirty,gameplaySourceSha256,auditSourceSha256},target,seeds,maxBattles,roundMs,inventoryPolicy,policies:summaries,rows,
 limitations:['All cases have balanced Bones/Essence/Herbs/Stone action ledgers; target completion is reported separately and failures/stalls are retained.','Fixed starter-crew policies, bounded attempts and spread deterministic seeds are not a player win-rate or optimal-strategy guarantee.','Simulated timer durations exclude human decisions, rendering/loading delays and unmodelled side activities; do not present them as observed player completion times.','This is private development evidence, not a gameplay update or public-release approval.']};
if(options.has('--output')){const output=resolve(options.get('--output'));await mkdir(dirname(output),{recursive:true});await writeFile(output,JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify({kind:report.kind,source:report.source,target,seeds,maxBattles,roundMs,inventoryPolicy,policies:report.policies},null,2));
