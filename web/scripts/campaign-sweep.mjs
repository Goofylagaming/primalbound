import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {runCampaignSweep} from './lib/campaign-sweep.mjs';
const args=process.argv.slice(2),allowed=new Set(['--seeds','--from','--to','--output']);
for(let i=0;i<args.length;i+=2)if(!allowed.has(args[i])||!args[i+1])throw Error('Usage: node scripts/campaign-sweep.mjs [--seeds 1..100] [--from stage] [--to stage] [--output report.json]');
const value=key=>{const i=args.indexOf(key);return i<0?null:args[i+1];};
const report=runCampaignSweep({seeds:Number(value('--seeds')||3),fromStage:Number(value('--from')||1),toStage:value('--to')===null?undefined:Number(value('--to')),onProgress:progress=>console.error(JSON.stringify({progress}))});
if(value('--output')){const output=resolve(value('--output'));await mkdir(dirname(output),{recursive:true});await writeFile(output,JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify({kind:report.kind,fullCampaign:report.fullCampaign,stages:report.stages,runs:report.runs,preparedWins:report.preparedWins,passed:report.passed,tiers:report.tiers,failedStages:report.rows.filter(r=>r.preparedWins<report.seeds).map(r=>r.stage)},null,2));
if(!report.passed)process.exitCode=1;
