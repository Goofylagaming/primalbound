import {fieldPerk} from '../../src/fieldSkills.js';
import * as growthActions from '../../src/growthActions.js';
import {AUDIT_INVENTORY_POLICIES,auditSalvageSelection} from './inventory-policy.mjs';
import * as game from '../../src/game.js';
import * as growth from '../../src/growth.js';
import * as gear from '../../src/equipment.js';
import * as legacy from '../../src/legacySystems.js';
import * as combat from '../../src/combatV2.js';
import * as gathering from '../../src/campSkills.js';
import * as crafting from '../../src/crafting.js';
export const EARNED_PROGRESS_CLOCK=Date.UTC(2026,9,29,0);
const randomFrom=seed=>{let state=seed>>>0;return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);};

export function runEarnedProgression(options={}){return runEarnedProgressionSession(options).report;}

/** In-memory generated state for continuing the audit; never a player-save export. */
export function runEarnedProgressionSession({target=1000,seed=1,maxBattles=5000,gearCap=10,campCap=10,roundMs=940,inventoryPolicy='keep-best-three'}={}){
 if(!Number.isInteger(target)||target<1||target>game.encounters.length)throw Error('Invalid target');
 if(!Number.isInteger(maxBattles)||maxBattles<1||maxBattles>100000)throw Error('Invalid battle budget');
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid seed');
 if(!Number.isInteger(gearCap)||gearCap<1||gearCap>10)throw Error('Invalid gear cap');
 if(!Number.isInteger(campCap)||campCap<0||campCap>10)throw Error('Invalid camp policy cap');
 if(![240,450,940].includes(roundMs))throw Error('Invalid simulated battle cadence');
 if(!AUDIT_INVENTORY_POLICIES.includes(inventoryPolicy))throw Error('Invalid audit inventory policy');
 let clock=EARNED_PROGRESS_CLOCK;
 let save=game.newSave(clock),random=randomFrom(seed),farm=false,attempts=0,rounds=0,losses=0,firstLoss=null;
 const initial={bones:save.bones,essence:save.essence,stones:save.idle.stones,herbs:save.idle.herbs};
 const ledger={bones:{initial:initial.bones,campaign:0,salvage:0,gathering:0,growth:0,gear:0,workshop:0},essence:{initial:initial.essence,campaign:0,awakening:0},stones:{initial:initial.stones,salvage:0,gathering:0,gear:0,workshop:0},herbs:{initial:initial.herbs,gathering:0,workshop:0}};
 const timing={battleMs:0,gatherWaitMs:0,craftWaitMs:0};
 const actions=[],checkpoints=[],counts={growth:0,gearUpgrades:0,salvaged:0,talents:0,awakenings:0,replays:0,workshop:0,gatheringCycles:0},crew=[...save.formation];
 const apply=(kind,result,delta={bones:0,essence:0,stones:0},detail={})=>{
  if(!result?.ok||!result.save)throw Error(kind+': '+(result?.reason||'missing state'));
  const next=result.save;
  for(const [key,before,after] of [['bones',save.bones,next.bones],['essence',save.essence,next.essence],['stones',save.idle.stones,next.idle.stones],['herbs',save.idle.herbs,next.idle.herbs]])
   if(!Number.isSafeInteger(after)||after<0||after!==before+(delta[key]||0))throw Error(kind+' broke '+key+' accounting');
  save=next;actions.push({kind,at:clock,...detail,delta});
 };
 const pack=()=>crew.map(id=>save.dinos.find(d=>d.id===id));
 const loadouts=()=>Object.fromEntries(crew.map(id=>[id,Object.values(save.inventory.equipped[id]||{}).map(uid=>{const item=save.inventory.items.find(i=>i.uid===uid);return {baseId:item.baseId,level:item.level};})]));
 function claimGathering(result){
  const {reward,activity,cycles}=result.preview;
  apply('gather',result,reward,{activity:activity.id,cycles});
  for(const key of ['bones','herbs','stones'])ledger[key].gathering+=reward[key];
  counts.gatheringCycles+=cycles;
 }
 function improveWorkshop(){
  const recipe=crafting.RECIPES.filter(r=>['claws','guard'].includes(r.output)&&(save.idle[r.output]||0)<campCap)
   .sort((a,b)=>(save.idle[a.output]||0)-(save.idle[b.output]||0)||a.id.localeCompare(b.id))[0];
  if(!recipe||save.bones<recipe.cost.bones)return false;
  const current=gathering.collectGathering(save,clock);if(current.ok)claimGathering(current);
  for(const [resource,activity] of [['stones','stone-ridge'],['herbs','fern-trail']]){
   if(save.idle[resource]>=recipe.cost[resource])continue;
   const changed=gathering.selectGatheringActivity(save,activity,clock);
   if(changed.ok)claimGathering(changed);
   else if(gathering.activeGathering(save).activity.id!==activity)throw Error(changed.reason);
   while(save.idle[resource]<recipe.cost[resource]){
    const wait=gathering.gatheringPreview(save,clock).nextMs;
    if(!Number.isSafeInteger(wait)||wait<=0)throw Error('Gathering did not advance');
    clock+=wait;timing.gatherWaitMs+=wait;
    claimGathering(gathering.collectGathering(save,clock));
   }
  }
  const started=crafting.startCrafting(save,recipe.id,1,clock);
  if(!started.ok)throw Error(started.reason);
  const cost=started.quote.cost;
  apply('craft-start',started,{bones:-cost.bones,herbs:-cost.herbs,stones:-cost.stones},{recipe:recipe.id,readyAt:started.job.readyAt});
  for(const key of ['bones','herbs','stones'])ledger[key].workshop+=cost[key];
  timing.craftWaitMs+=started.job.readyAt-clock;clock=started.job.readyAt;
  const before=save.idle[recipe.output]||0,collected=crafting.collectCrafting(save,started.job.id,clock);
  apply('craft-collect',collected,undefined,{recipe:recipe.id});
  if(save.idle[recipe.output]!==before+1)throw Error('Craft output was not earned');
  counts.workshop++;return true;
 }
 function prepare(){
  // Choose legal item actions using the UI's contribution metric; stable catalog/order ties avoid UUID randomness.
  for(const id of crew)for(const {id:slot} of gear.EQUIPMENT_SLOTS){
   let best=null,gain=0;
   const candidates=save.inventory.items.map((item,index)=>({item,index})).filter(({item})=>gear.gearDefinition(item.baseId)?.slot===slot)
    .sort((a,b)=>a.item.baseId.localeCompare(b.item.baseId)||a.item.level-b.item.level||a.item.obtainedAt-b.item.obtainedAt||a.index-b.index);
   for(const {item} of candidates){
    if(save.inventory.equipped[id]?.[slot]===item.uid)continue;
    const result=gear.compareGear(save,id,item.uid);if(!result.ok||result.lost.length)continue;
    const value=result.delta.attack+result.delta.hp/5;
    if(value>gain){best=item;gain=value;}
   }
   if(best)apply('equip',gear.equipGear(save,id,best.uid),undefined,{id,baseId:best.baseId});
  }
  const spare=auditSalvageSelection(save,inventoryPolicy);
  if(spare.length){const result=gear.salvageGear(save,spare.map(item=>item.uid));
   apply('salvage',result,{bones:result.reward.bones,stones:result.reward.stones},{items:spare.map(i=>({baseId:i.baseId,level:i.level}))});
   ledger.bones.salvage+=result.reward.bones;ledger.stones.salvage+=result.reward.stones;counts.salvaged+=spare.length;
  }
  for(const id of crew)for(const uid of Object.values(save.inventory.equipped[id]||{})){
   while(save.inventory.items.find(item=>item.uid===uid).level<gearCap){
    const item=save.inventory.items.find(item=>item.uid===uid),result=gear.upgradeGear(save,uid);if(!result.ok)break;
    apply('upgrade',result,{bones:-result.cost.bones,stones:-result.cost.stones},{id,baseId:item.baseId,from:item.level,to:item.level+1});
    ledger.bones.gear+=result.cost.bones;ledger.stones.gear+=result.cost.stones;counts.gearUpgrades++;
   }
  }
  while(true){const selected=pack().filter(d=>growth.growthPercent(d)<100).sort((a,b)=>a.level-b.level||crew.indexOf(a.id)-crew.indexOf(b.id))[0];
   if(!selected)break;const result=growthActions.trainGrowth(save,selected.id);if(!result.ok)break;
   const rebate=Math.floor(result.cost*fieldPerk(save,'beastcraft')/100);apply('growth',result,{bones:-result.cost+rebate},{id:selected.id,from:selected.level,to:selected.level+1});
   ledger.bones.growth+=result.cost-rebate;counts.growth++;
  }
  for(const id of crew){
   for(const branch of [id==='tri'?'fortitude':'ferocity','instinct'])for(let n=0;n<5;n++){
    const result=legacy.assignTalent(save,id,branch);if(!result.ok)break;
    apply('talent',result,undefined,{id,branch});counts.talents++;
   }
   const result=growthActions.awakenPrime(save,id);if(result.ok){apply('awaken',result,{essence:-growth.PRIME_ESSENCE_COST},{id});ledger.essence.awakening+=growth.PRIME_ESSENCE_COST;counts.awakenings++;}
  }
 }
 prepare();
 let stop='battle-budget';
 while(save.stage<=target&&attempts<maxBattles){
  let encounter=game.encounters[save.stage-1];
  if(farm){let index=save.stage-2;while(index>0&&game.encounters[index].boss)index--;encounter=game.encounters[index];}
  if(!gear.hasMutantLootCapacity(save,encounter)){stop='inventory-capacity';break;}
  const frontier=save.stage,first=encounter.global===frontier;
  let battle=combat.createBattle(encounter,pack(),save);
  while(!battle.ended&&battle.turn<120)battle=combat.advanceBattle(battle,encounter,random);
  if(!battle.ended){stop='battle-turn-limit';break;}
  attempts++;rounds+=battle.turn;
  clock+=battle.turn*roundMs;timing.battleMs+=battle.turn*roundMs;
  if(!first)counts.replays++;
  actions.push({kind:'battle',startedAt:clock-battle.turn*roundMs,endedAt:clock,stage:encounter.global,frontier,victory:battle.victory,rounds:battle.turn});
  if(!battle.victory){losses++;firstLoss??={stage:encounter.global,frontier,attempt:attempts,levels:pack().map(d=>({id:d.id,level:d.level})),loadouts:loadouts()};
   if(improveWorkshop()){prepare();farm=false;continue;}
   if(save.stage===1){stop='fresh-pack-stall';break;}farm=true;continue;
  }
  const drops=[...gear.rollEncounterLoot(encounter,1,random,clock),...(first?gear.firstClearGuardianGear(encounter,clock):[])];
  const bonus=first?encounter.firstClear:{bones:0,essence:0,shards:0};
  const bones=encounter.reward+bonus.bones+Math.floor(encounter.reward*fieldPerk(save,'tracking')/100),essence=encounter.essence+bonus.essence;
  const ownedGear=new Set(save.inventory.items.map(item=>item.uid));
  const credited=gear.awardCampaignVictory(save,encounter,battle,drops,clock);
  const received=credited.inventory.items.filter(item=>!ownedGear.has(item.uid));
  apply('victory',{ok:true,save:credited},{bones,essence},{stage:encounter.global,first,rolledDrops:drops.map(d=>d.baseId),drops:received.map(d=>d.baseId)});
  if(save.stage!==(first?frontier+1:frontier))throw Error('Invalid frontier change');
  ledger.bones.campaign+=bones;ledger.essence.campaign+=essence;
  prepare();farm=false;
  if(first&&(encounter.boss||encounter.global===target))checkpoints.push({stage:encounter.global,attempts,losses,replays:counts.replays,rounds,elapsedMs:clock-EARNED_PROGRESS_CLOCK,claws:save.idle.claws,guard:save.idle.guard,levels:pack().map(d=>({id:d.id,level:d.level,prime:d.prime})),bones:save.bones,loadouts:loadouts()});
 }
 if(save.stage>target)stop='target-cleared';
 const balances={bones:save.bones,essence:save.essence,stones:save.idle.stones,herbs:save.idle.herbs};
 const calculated={bones:initial.bones+ledger.bones.campaign+ledger.bones.salvage+ledger.bones.gathering-ledger.bones.growth-ledger.bones.gear-ledger.bones.workshop,stones:initial.stones+ledger.stones.salvage+ledger.stones.gathering-ledger.stones.gear-ledger.stones.workshop,herbs:initial.herbs+ledger.herbs.gathering-ledger.herbs.workshop,essence:initial.essence+ledger.essence.campaign-ledger.essence.awakening};
 for(const key of Object.keys(balances))if(calculated[key]!==balances[key])throw Error('Final '+key+' ledger does not balance');
 if(timing.battleMs+timing.gatherWaitMs+timing.craftWaitMs!==clock-EARNED_PROGRESS_CLOCK)throw Error('Timeline does not balance');
 const report={kind:'earned-starter-campaign-audit',seed,target,maxBattles,gearCap,campCap,roundMs,inventoryPolicy,inventory:{count:save.inventory.items.length,capacity:gear.inventoryCapacity(save)},timing:{...timing,elapsedMs:clock-EARNED_PROGRESS_CLOCK},cleared:save.stage-1,stop,attempts,losses,rounds,counts,balances,ledger,maxTotalGrowth:Math.max(...pack().map(growth.totalGrowthPercent)),campUpgrades:{claws:save.idle.claws,guard:save.idle.guard},levels:pack().map(d=>({id:d.id,level:d.level,prime:d.prime})),firstLoss,checkpoints,actions,
  limitations:['A specific starter-crew policy, not optimal play or a guarantee for every pack.','No synthetic resource top-ups beyond normal starter grants, recruited replacements, Prime Growth, side activities or claimed milestone rewards.','Workshop policy caps are preparation choices, not claims about game-wide limits. Camp cap zero excludes gathering/crafting entirely.','All state changes come from actual game actions, including one-worker gathering, crafting costs, skill progress and completion timers.','Manual campaign battles are free in the current game; no stamina sweeps are simulated.','Elapsed time is a simulation using the chosen current UI battle cadence, serial craft waits and one worker. It excludes human decisions, loading and rendering delays and is not a real-player completion-time claim.','The selected inventory policy either retains all set spares or keeps the three strongest unlocked unequipped spares per set/slot using actual upgraded stats. Equipped, locked and Ancient items are protected. The policy does not deliberately assemble a set.','No player saves are read, written or exported. UUIDs are excluded from output; combat and loot use a seeded random stream.']};
 return {report,save,clock};
}
