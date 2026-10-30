import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {runEarnedProgressionSession} from './lib/earned-progression.mjs';
import {continueEarnedEndgameSession} from './lib/earned-endgame.mjs';
import {calibrateEarnedAscent} from './lib/prime-ascent-calibration.mjs';

const flags=new Map(),allowed=new Set(['--campaign-seeds','--combat-seeds','--output']);
for(let i=2;i<process.argv.length;i+=2){const flag=process.argv[i],value=process.argv[i+1];if(!allowed.has(flag)||!value||value.startsWith('--')||flags.has(flag))throw Error('Use --campaign-seeds 1..20, --combat-seeds 1..100 and --output report.json');flags.set(flag,value);}
const integer=(key,fallback,max)=>{const n=Number(flags.get(key)??fallback);if(!Number.isInteger(n)||n<1||n>max)throw Error('Invalid '+key);return n;};
const campaigns=integer('--campaign-seeds',3,20),combats=integer('--combat-seeds',10,100),root=fileURLToPath(new URL('../../',import.meta.url));
const sourceHash=createHash('sha256');async function walk(url,prefix=''){for(const entry of(await readdir(url,{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){const name=prefix+entry.name,child=new URL(encodeURIComponent(entry.name)+(entry.isDirectory()?'/':''),url);if(entry.isDirectory())await walk(child,name+'/');else if(entry.isFile())sourceHash.update(name+'\0').update(await readFile(child)).update('\0');else throw Error('Unsupported source entry');}}
await walk(new URL('../src/',import.meta.url));const auditHash=createHash('sha256');for(const name of['prime-ascent-calibration.mjs','lib/prime-ascent-calibration.mjs','lib/earned-endgame.mjs','lib/earned-progression.mjs'])auditHash.update(name+'\0').update(await readFile(new URL(name,import.meta.url))).update('\0');
const git=args=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim(),source={commit:git(['rev-parse','HEAD']),gameplaySourceTree:git(['rev-parse','HEAD:web/src']),gameplayTrackedChanges:git(['status','--porcelain','--untracked-files=all','--','web/src']),gameplaySourceSha256:sourceHash.digest('hex'),auditSourceSha256:auditHash.digest('hex')},runs=[];
for(let i=1;i<=campaigns;i++){
 const seed=Math.imul(i,0x9e3779b1)>>>0,campaign=runEarnedProgressionSession({target:10000,maxBattles:25000,seed}),earned=continueEarnedEndgameSession(campaign,{policy:'proof-only',seed});
 if(earned.report.stop!=='frontier-cleared')throw Error('Earned path incomplete for '+seed+': '+earned.report.stop);
 const run=calibrateEarnedAscent(earned,{seeds:combats});run.rows=run.rows.map(({results,...row})=>row);runs.push(run);console.error(JSON.stringify({campaignSeed:seed,cohorts:run.cohorts.map(c=>c.id),candidateGroups:run.rows.length,combatRuns:run.rows.length*combats}));
}
const report={kind:'private-earned-ascent-calibration-matrix',source,campaignSeeds:campaigns,combatSeeds:combats,runs,selectedLiveValues:false,gameContentChanged:false};if(flags.has('--output')){const path=resolve(flags.get('--output'));await mkdir(dirname(path),{recursive:true});await writeFile(path,JSON.stringify(report,null,2)+'\n');}console.log(JSON.stringify({kind:report.kind,source,campaigns,candidateGroups:runs.reduce((sum,r)=>sum+r.rows.length,0),combatRuns:runs.reduce((sum,r)=>sum+r.rows.length*combats,0),selectedLiveValues:false},null,2));
