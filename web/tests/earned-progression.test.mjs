import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {runEarnedProgression,EARNED_PROGRESS_CLOCK} from '../scripts/lib/earned-progression.mjs';
import {newSave} from '../src/game.js';
import {gearDefinition} from '../src/equipment.js';
import {RECIPES} from '../src/crafting.js';

const prepared=runEarnedProgression({target:1000,seed:1,maxBattles:2000});

function assertActionLedger(report){
 const fresh=newSave(EARNED_PROGRESS_CLOCK),balances={bones:fresh.bones,essence:fresh.essence,stones:fresh.idle.stones,herbs:fresh.idle.herbs};
 for(const action of report.actions)if(action.delta)for(const key of Object.keys(balances)){
  balances[key]+=action.delta[key]||0;
  assert.ok(Number.isSafeInteger(balances[key])&&balances[key]>=0,action.kind+' cannot borrow '+key);
 }
 assert.deepEqual(balances,report.balances);
}

test('fresh starter pack earns a complete first tier with resources conserved through every action',()=>{
 assert.equal(prepared.stop,'target-cleared');assert.equal(prepared.cleared,1000);
 assert.equal(prepared.maxTotalGrowth,100);assert.equal(prepared.ledger.bones.initial,450);assert.equal(prepared.counts.growth,297);
 assert.ok(prepared.counts.workshop>0);assert.equal(prepared.counts.awakenings,3);
 assert.equal(prepared.campUpgrades.claws+prepared.campUpgrades.guard,prepared.counts.workshop);
 assertActionLedger(prepared);
 const {battleMs,gatherWaitMs,craftWaitMs,elapsedMs}=prepared.timing;
 assert.equal(battleMs,prepared.rounds*prepared.roundMs);
 assert.equal(elapsedMs,battleMs+gatherWaitMs+craftWaitMs);
});

function assertEquipmentProvenance(report){
 const fresh=newSave(EARNED_PROGRESS_CLOCK),stock=new Map(),starter=new Set(fresh.inventory.items.map(i=>i.baseId));
 let frontier=1;
 const change=(baseId,level,amount)=>{const key=baseId+':'+level,next=(stock.get(key)||0)+amount;assert.ok(next>=0,'Cannot invent or reuse '+key);stock.set(key,next);};
 for(const item of fresh.inventory.items)change(item.baseId,item.level,1);
 for(const action of report.actions){
  if(action.kind==='victory'){
   assert.ok(action.stage<=frontier);
   if(action.first){assert.equal(action.stage,frontier);frontier++;}
   for(const id of action.drops)change(id,1,1);
  }
  if(action.kind==='equip'){
   assert.ok(starter.has(action.baseId)||gearDefinition(action.baseId).unlock<frontier);
   assert.ok([...stock].some(([key,count])=>key.startsWith(action.baseId+':')&&count>0));
  }
  if(action.kind==='upgrade'){assert.equal(action.to,action.from+1);assert.ok(action.to<=10);change(action.baseId,action.from,-1);change(action.baseId,action.to,1);}
  if(action.kind==='salvage')for(const item of action.items)change(item.baseId,item.level,-1);
 }
 assert.equal(frontier,report.cleared+1);
 assert.equal([...stock.values()].reduce((sum,count)=>sum+count,0),report.inventory.count);
}

test('equipment provenance comes from starter grants and actual received loot before use',()=>assertEquipmentProvenance(prepared));

test('one-worker materials and completed crafting timers precede every pack upgrade',()=>{
 let pending=null,completed=0,gatheredHerbs=0;
 for(const action of prepared.actions){
  if(action.kind==='gather'){assert.ok(action.cycles>=0);gatheredHerbs+=action.delta.herbs;}
  if(action.kind==='craft-start'){
   assert.equal(pending,null);pending=action;
   const recipe=RECIPES.find(r=>r.id===action.recipe);
   for(const key of ['bones','herbs','stones'])assert.equal(action.delta[key],-recipe.cost[key]);
   assert.equal(action.readyAt-action.at,recipe.seconds*1000);
  }
  if(action.kind==='craft-collect'){
   assert.ok(pending);assert.equal(action.recipe,pending.recipe);assert.ok(action.at>=pending.readyAt);
   pending=null;completed++;
  }
 }
 assert.equal(pending,null);assert.equal(completed,prepared.counts.workshop);
 assert.ok(gatheredHerbs>=prepared.ledger.herbs.workshop);
});

test('seeded decisions and action traces reproduce despite random item UUIDs',()=>{
 assert.deepEqual(runEarnedProgression({target:1000,seed:1,maxBattles:2000}),prepared);
});

test('bounded unfinished runs remain unfinished and reject invalid policy inputs',()=>{
 const short=runEarnedProgression({target:1000,maxBattles:1,campCap:0});
 assert.equal(short.stop,'battle-budget');assert.ok(short.cleared<1000);assert.equal(short.attempts,1);
 assert.equal(short.counts.workshop,0);assert.equal(short.counts.gatheringCycles,0);assertActionLedger(short);
 for(const invalid of [{target:0},{target:10001},{target:1.5},{maxBattles:0},{maxBattles:100001},{seed:-1},{seed:2**32},{seed:NaN},{gearCap:0},{gearCap:11},{campCap:-1},{campCap:11},{roundMs:500},{inventoryPolicy:'discard-all'}])assert.throws(()=>runEarnedProgression(invalid));
});

test('CLI preserves budget-limited comparison cases and rejects malformed requests',async()=>{
 const cwd=fileURLToPath(new URL('../',import.meta.url)),script='scripts/earned-progression.mjs';
 const dir=await mkdtemp(join(tmpdir(),'primalbound-earned-audit-')),output=join(dir,'report.json');
 const result=spawnSync(process.execPath,[script,'--seeds','1','--target','10','--max-battles','1','--compare','--output',output],{cwd,encoding:'utf8',timeout:20000});
 assert.equal(result.status,0,result.stderr);
 const report=JSON.parse(await readFile(output,'utf8'));
 assert.match(report.source.commit,/^[a-f0-9]{40}$/);assert.match(report.source.gameplaySourceSha256,/^[a-f0-9]{64}$/);
 assert.equal(report.rows.length,3);
 assert.ok(report.policies.every(p=>p.targetCleared===0&&p.stops['battle-budget']===1));
 assert.ok(report.rows.every(row=>row.stop==='battle-budget'&&row.cleared<10&&!('save' in row)&&!('actions' in row)));
 for(const args of [['--unknown'],['--seeds','0'],['--output'],['--round-ms','500'],['--inventory','discard-all'],['--target','1','--target','2']]){
  const failed=spawnSync(process.execPath,[script,...args],{cwd,encoding:'utf8',timeout:20000});assert.notEqual(failed.status,0);
 }
});


test('earned progression crosses the old inventory boundary through real set salvage',()=>{
 const report=runEarnedProgression({target:4000,maxBattles:6000,seed:0x9e3779b1});
 assert.equal(report.stop,'target-cleared');assert.equal(report.cleared,4000);
 assert.ok(report.inventory.count<report.inventory.capacity);
 assert.ok(report.actions.some(action=>action.kind==='salvage'&&action.items.some(item=>gearDefinition(item.baseId).setId)));
 assertActionLedger(report);assertEquipmentProvenance(report);
});
