import {encounters} from '../../src/game.js';
import {EQUIPMENT,gearDefinition,rollEncounterLoot,firstClearGuardianGear,upgradeGear} from '../../src/equipment.js';
import {totalGrowthPercent} from '../../src/growth.js';
import {createBattle,advanceBattle} from '../../src/combatV2.js';
import {preparedBalanceSave,campaignPreparation,seededRandom,BALANCE_CLOCK} from './endgame-balance.mjs';

const slots=['fang','hide','relic'],ids=['tri','spino','rex'];
let acquisitionModel;
function acquisitions(){
 if(acquisitionModel)return acquisitionModel;
 const definitions=EQUIPMENT.filter(item=>!item.setId&&!item.ancientId),records=new Map(definitions.map(item=>[item.id,{repeatableFrom:Infinity,guaranteedStages:[]}])) ,seen=new Set();
 for(const encounter of encounters){
  for(const item of firstClearGuardianGear(encounter,BALANCE_CLOCK)){const record=records.get(item.baseId);if(record)record.guaranteedStages.push(encounter.global);}
  const key=JSON.stringify({boss:!!encounter.boss,tier:encounter.tier,mutation:encounter.mutation?.id||null,legendary:encounter.global>=180,epic:encounter.global>=55,rare:encounter.global>=10,eligible:definitions.filter(item=>item.unlock<=encounter.global).map(item=>item.id)});
  if(seen.has(key))continue;seen.add(key);
  for(const rarity of [0,.1,.2,.8])for(let pick=0;pick<definitions.length;pick++){
   let call=0;const random=()=>{const index=call++;if(!encounter.boss&&index===0)return 0;return index===(encounter.boss?0:1)?rarity:pick/definitions.length;};
   for(const item of rollEncounterLoot(encounter,1,random,BALANCE_CLOCK)){const record=records.get(item.baseId);if(record)record.repeatableFrom=Math.min(record.repeatableFrom,encounter.global);}
  }
 }
 acquisitionModel={definitions,records};return acquisitionModel;
}
export function campaignGearPlan(stage,model=null){
 if(stage===1)return [{owner:'tri',slot:'hide',id:'bark-plating',uid:'starter-armor',sourceStage:0,sourceKind:'granted'},{owner:'spino',slot:'relic',id:'old-amber',uid:'starter-relic',sourceStage:0,sourceKind:'granted'},{owner:'rex',slot:'fang',id:'flint-fangs',uid:'starter-weapon',sourceStage:0,sourceKind:'granted'}];
 const {definitions,records}=model||acquisitions(),used=new Map(),plan=[];
 for(const owner of ids)for(const slot of slots){
  const def=definitions.filter(item=>{const source=records.get(item.id);return item.slot===slot&&item.unlock<stage&&(source.repeatableFrom<stage||source.guaranteedStages.filter(at=>at<stage).length>(used.get(item.id)||0));}).sort((a,b)=>(b.attack+b.hp*.1)-(a.attack+a.hp*.1))[0];
  if(!def)throw Error('No demonstrably earned gear for '+stage+'/'+slot);
  const source=records.get(def.id),copy=used.get(def.id)||0,repeatable=source.repeatableFrom<stage;used.set(def.id,copy+1);
  plan.push({owner,slot,id:def.id,uid:'campaign-audit-'+owner+'-'+slot,sourceStage:repeatable?source.repeatableFrom:source.guaranteedStages[copy],sourceKind:repeatable?'repeatable-campaign-drop':'once-only-guardian',copy:copy+1});
 }
 return plan;
}
const signature=plan=>plan.map(item=>item.owner+':'+item.slot+':'+item.id).join('|');
export function campaignSweepFixture(stage,{prepared=true}={}){
 if(!Number.isInteger(stage)||stage<1||stage>encounters.length)throw Error('Stage must be a campaign encounter.');
 const plan=campaignGearPlan(stage);let save=preparedBalanceSave({stage,gearLevel:0});save={...save,idle:{...save.idle,herbs:10000,stones:10000},inventory:{...save.inventory,equipped:Object.fromEntries(ids.map(id=>[id,{}]))}};
 for(const item of plan){if(stage>1)save.inventory.items.push({uid:item.uid,baseId:item.id,level:1,obtainedAt:BALANCE_CLOCK});save.inventory.equipped[item.owner][item.slot]=item.uid;}
 if(prepared)save=campaignPreparation(save);else for(const item of plan)while(save.inventory.items.find(gear=>gear.uid===item.uid).level<5){const upgraded=upgradeGear(save,item.uid);if(!upgraded.ok)throw Error(upgraded.reason);save=upgraded.save;}
 const gear=plan.map(item=>({...item,level:save.inventory.items.find(gear=>gear.uid===item.uid).level,unlock:gearDefinition(item.id).unlock}));
 for(const item of gear){const def=gearDefinition(item.id);if(def.setId||def.ancientId||item.sourceStage>=stage||(stage>1&&def.unlock>=stage))throw Error('Sweep borrowed unearned equipment.');}
 if(save.formation.some(id=>totalGrowthPercent(save.dinos.find(d=>d.id===id))>100))throw Error('Campaign sweep borrowed Prime Growth.');
 return {save,gear,signature:signature(plan)};
}
function runFight(save,encounter,seed){
 const crew=save.formation.map(id=>save.dinos.find(d=>d.id===id)),random=seededRandom(seed);let battle=createBattle(encounter,crew,save);
 while(!battle.ended&&battle.turn<120)battle=advanceBattle(battle,encounter,random);
 if(!Number.isFinite(battle.heroHP)||!Number.isFinite(battle.enemyHP)||!Number.isFinite(battle.heroMax))throw Error('Non-finite campaign result.');
 return {win:battle.ended&&battle.victory===true,rounds:battle.turn,health:Math.round(10000*battle.heroHP/battle.heroMax)/100,stalled:!battle.ended};
}
export function runCampaignSweep({seeds=3,fromStage=1,toStage=encounters.length,includeComparison=true,onProgress}={}){
 if(!Number.isInteger(seeds)||seeds<1||seeds>100)throw Error('Seed count must be 1..100.');
 if(!Number.isInteger(fromStage)||!Number.isInteger(toStage)||fromStage<1||toStage>encounters.length||fromStage>toStage)throw Error('Choose an ordered campaign stage range.');
 if(typeof includeComparison!=='boolean')throw Error('Comparison choice must be boolean.');
 const seedValues=Array.from({length:seeds},(_,index)=>Math.imul(index+1,0x9e3779b1)>>>0),cache=new Map(),rows=[],bands=new Map(),tiers=new Map();
 for(let stage=fromStage;stage<=toStage;stage++){
  const encounter=encounters[stage-1];if(encounter.global!==stage)throw Error('Campaign encounter numbering changed.');
  const result={stage,tier:encounter.tier,enemy:encounter.enemy,guardian:!!(encounter.boss||encounter.finalGuardian),preparedWins:0,preparedLowestHealth:100,preparedMaxRounds:0,preparedStalls:0,...(includeComparison?{comparisonWins:0,comparisonStalls:0}:{})};
  for(const prepared of includeComparison?[true,false]:[true]){
   const key=(prepared?'prepared:':'comparison:')+signature(campaignGearPlan(stage));
   if(!cache.has(key)){const fixture=campaignSweepFixture(stage,{prepared});cache.set(key,fixture);bands.set(key,{prepared,firstStage:stage,lastStage:stage,gear:fixture.gear});}
   const base=cache.get(key),save={...base.save,stage};bands.get(key).lastStage=stage;
   for(const seed of seedValues){
    const outcome=runFight(save,encounter,seed);
    if(prepared){result.preparedWins+=outcome.win?1:0;result.preparedLowestHealth=Math.min(result.preparedLowestHealth,outcome.health);result.preparedMaxRounds=Math.max(result.preparedMaxRounds,outcome.rounds);result.preparedStalls+=outcome.stalled?1:0;}
    else {result.comparisonWins+=outcome.win?1:0;result.comparisonStalls+=outcome.stalled?1:0;}
   }
  }
  rows.push(result);const tier=tiers.get(result.tier)||{tier:result.tier,stages:0,runs:0,preparedWins:0,preparedStalls:0,lowestHealth:100,...(includeComparison?{comparisonWins:0,comparisonStalls:0}:{})};
  tier.stages++;tier.runs+=seeds;tier.preparedWins+=result.preparedWins;tier.preparedStalls+=result.preparedStalls;tier.lowestHealth=Math.min(tier.lowestHealth,result.preparedLowestHealth);if(includeComparison){tier.comparisonWins+=result.comparisonWins;tier.comparisonStalls+=result.comparisonStalls;}tiers.set(result.tier,tier);
  if(onProgress&&(stage%1000===0||stage===toStage))onProgress({stage,toStage,completed:rows.length});
 }
 const preparedWins=rows.reduce((n,r)=>n+r.preparedWins,0),runs=rows.length*seeds;
 return {kind:'synthetic-all-stage-campaign-sweep',fixtureClock:new Date(BALANCE_CLOCK).toISOString(),fromStage,toStage,seeds,seedValues,includeComparison,seedStrategy:'Distinct multiplicatively spread unsigned 32-bit seeds; deterministic, not a statistical guarantee.',stages:rows.length,runs,preparedWins,passed:preparedWins===runs,fullCampaign:fromStage===1&&toStage===encounters.length,
  preparation:'100% natural Growth, three awakened Primes, no Prime Growth, mutations, Titan boosts, sets or Ancient relics. Prepared: original earned talent budget, ordinary gear with actual pre-clear campaign reward sources and bounded once-only copies at +10, ten collected Razor Claws and Scale Guard orders each. Stage 1 uses only granted starter items. Comparison: ordinary +5, unspent talents, zero camp upgrades.',
  limitations:['Synthetic funded preparation, not a natural progression or grind-time model.','Only the fixed Triceratops / Spinosaurus / Tyrannosaurus formation and the requested deterministic seeds are covered.','Fresh health each campaign fight; no claim about carried-health side activities.', 'Gear sources use actual campaign loot/first-clear functions and enforce finite artifact counts; no side-activity loot is assumed.','No player save is read, written, imported or exported. Losses and stalls remain in the report.','100% natural Growth plus existing Prime awakening is a feasibility fixture even at early stages, not a recommendation to grind before stage 1.'],
  tiers:[...tiers.values()],fixtureBands:[...bands.values()],rows};
}
