import {writeFile,mkdir} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {runBalanceReport} from './lib/endgame-balance.mjs';
const args=process.argv.slice(2),allowed=new Set(['--seeds','--output']);
for(let i=0;i<args.length;i+=2)if(!allowed.has(args[i])||!args[i+1])throw Error('Usage: node scripts/balance-report.mjs [--seeds 1..100] [--output report.json]');
const value=key=>{const index=args.indexOf(key);return index<0?null:args[index+1];};
const report=runBalanceReport({seeds:value('--seeds')===null?20:Number(value('--seeds'))});
if(value('--output')){const output=resolve(value('--output'));await mkdir(dirname(output),{recursive:true});await writeFile(output,JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify({kind:report.kind,scenarios:report.scenarioCount,passed:report.passed,summary:report.summary,failures:report.rows.filter(row=>!row.passed)},null,2));
if(!report.passed)process.exitCode=1;
