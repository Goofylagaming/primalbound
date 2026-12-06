import {retiredPartyConflict} from './retirementState.js';
import {recordCompanionDeed} from "./companionChronicle.js";
import {settleStamina,spendStamina} from "./progressionState.js";
import {PRIME_TRIALS} from "./primeTrials.js";
import {normalizePrimeTrials} from "./primeTrialState.js";
import {HYBRID_SPECIES} from "./genetics.js";
import {equipmentSetBonuses} from "./equipmentCatalog.js";
import {money,speciesForDino} from "./game.js";

const mechanic=(id,name,description,warning,pattern,period)=>Object.freeze({id,name,description,warning,pattern,period});
const reward=(bones,essence,shards)=>Object.freeze({bones,essence,shards});
const mutation=(id,name,special,attackName)=>Object.freeze({id,kind:"PRIME FRONTIER ANOMALY",name,special,attackName});
const PRIME_FRONTIER_HUNT_IDS=["frontier-crown-of-ash","frontier-prime-growth","frontier-setbound","frontier-hybrid-echo","frontier-prime-territory"];
// Frontier source encounters already carry Tier 10 scaling; these values add
// the Hunt's challenge on top of that baseline rather than scaling it twice.
export const PRIME_FRONTIER_HUNTS=Object.freeze([
 Object.freeze({id:PRIME_FRONTIER_HUNT_IDS[0],rank:1,name:"Crown of Ash",subtitle:"Prove your Prime warpack can hold a frontier line.",sourceStage:9200,enemy:"RIFTGLASS SENTINEL · PRIME FRONTIER",icon:"♜",stamina:45,
  healthMultiplier:.8,attackMultiplier:.015,proof:"prime-team",proofLabel:"Three active roles and one awakened Prime.",
  mutation:mutation("frontier-riftglass","Riftglass Shell","iron-carapace","Glassback Counter"),
  mechanic:mechanic("frontier-rift-sunder","Riftglass Sunder","A warned strike pierces pack defenses and weakens guard mitigation.","RIFTGLASS SUNDER","sunder",3),
  firstReward:reward(180000,90,45)}),
 Object.freeze({id:PRIME_FRONTIER_HUNT_IDS[1],rank:2,name:"The Prime-Grown Maw",subtitle:"Meet the frontier with growth beyond the natural limit.",sourceStage:9500,enemy:"VENOM ECHO · PRIME FRONTIER",icon:"☣",stamina:50,
  healthMultiplier:.35,attackMultiplier:.008,proof:"prime-growth",proofLabel:"An active awakened Prime at 125% total Growth or higher.",
  mutation:mutation("frontier-venom-echo","Venom Echo","venom-flood","Echoing Venom Tide"),
  mechanic:mechanic("frontier-maw-faultline","Echoing Faultline","A warned arena fracture hits the pack and leaves unstable ground behind.","ECHOING FAULTLINE","faultline",4),
  firstReward:reward(240000,120,60)}),
 Object.freeze({id:PRIME_FRONTIER_HUNT_IDS[2],rank:3,name:"The Setbound Colossus",subtitle:"Bring a complete set and withstand an advanced guardian.",sourceStage:10000,enemy:"CONVERGENT COLOSSUS · PRIME FRONTIER",icon:"✦",stamina:55,
  healthMultiplier:.5,attackMultiplier:.008,proof:"set",proofLabel:"Any active companion wearing a complete three-piece equipment set.",
  mutation:mutation("frontier-convergent-apex","Convergent Apex","twin-jaws","Twin Fang Barrage"),
  mechanic:mechanic("frontier-colossus-verdict","Colossus Verdict","The guardian ascends below 60% Health, enrages below 25%, and telegraphs a pack-wide verdict.","COLOSSUS VERDICT","apex",3),
  firstReward:reward(320000,160,80)}),
 Object.freeze({id:PRIME_FRONTIER_HUNT_IDS[3],rank:4,name:"The Hybrid Echo",subtitle:"Hunt the anomaly with any hybrid in your active team.",sourceStage:10000,creature:"hybrid-apex-chimera",enemy:"VEILSTALKER · PRIME FRONTIER",icon:"◈",stamina:60,
  healthMultiplier:.5,attackMultiplier:.008,proof:"hybrid",proofLabel:"Any owned hybrid selected in the active team.",
  mutation:mutation("frontier-veilstalker","Veilstalker","camouflage","Phantom Pounce"),
  mechanic:mechanic("frontier-veil-lunge","Shattered Veil","A warned lunge hunts one companion through a fading veil.","SHATTERED VEIL","lunge",4),
  firstReward:reward(420000,210,105)}),
 Object.freeze({id:PRIME_FRONTIER_HUNT_IDS[4],rank:5,name:"Prime Territory: Firstlight",subtitle:"Close the frontier after mastering the Ancient Trail under Prime pressure.",sourceStage:10000,creature:"frosthowl",enemy:"FROSTHOWL LEVIATHAN · FIRSTLIGHT FRONTIER",icon:"✹",stamina:65,
  healthMultiplier:.3,attackMultiplier:.003,proof:"route",proofLabel:"Extract one fully cleared five-node Ancient Trail with Prime Territory.",
  mutation:mutation("frontier-firstlight","Firstlight Howl","frost-howl","Crownbreaking Howl"),
  mechanic:mechanic("frontier-firstlight-cleave","Firstlight Chorus","A warned crownfall sweep strikes two companions while the roar batters the whole pack.","FIRSTLIGHT CHORUS","cleave",3),
  firstReward:reward(550000,275,135)})
]);

const zeroReward=Object.freeze({bones:0,essence:0,shards:0});
const huntIndexes=new Map(PRIME_FRONTIER_HUNTS.map((hunt,index)=>[hunt.id,index]));
const frontierMask=value=>Number.isSafeInteger(value)&&value>=0?(value&31):0;
const huntBit=id=>huntIndexes.has(id)?1<<huntIndexes.get(id):0;
const activeDinos=save=>{
 const active=new Set((Array.isArray(save?.formation)?save.formation:save?.active||[]).slice(0,3));
 return (save?.dinos||[]).filter(d=>d?.owned&&active.has(d.id));
};
function proofStatus(save,proof){
 const crew=activeDinos(save);
 if(proof==="prime-team"){
  const roles=new Set(crew.map(d=>speciesForDino(d)?.role).filter(Boolean));
  const hasPrime=crew.some(d=>d.prime===true&&d.level>=100);
  return {ok:crew.length===3&&roles.size===3&&hasPrime,reason:"Select three companions with three different roles, including one awakened Prime."};
 }
 if(proof==="prime-growth")return {ok:crew.some(d=>d.prime===true&&d.level>=100&&Number(d.primeGrowth)>=25),reason:"Raise one active Prime to at least 125% total Growth."};
 if(proof==="set")return {ok:crew.some(d=>equipmentSetBonuses(d.id,save.inventory).sets.some(s=>s.count>=3)),reason:"Equip all three pieces of any set on an active companion."};
 if(proof==="hybrid"){
  const hybrids=new Set(HYBRID_SPECIES.map(d=>d.id));
  return {ok:crew.some(d=>hybrids.has(d.speciesId||d.id)),reason:"Select any owned hybrid in the active team."};
 }
 if(proof==="route")return {ok:Number.isSafeInteger(save?.operations?.primeTerritoryAncientTrailClears)&&save.operations.primeTerritoryAncientTrailClears>0,reason:"Finish and extract a five-node Ancient Trail with the Prime Territory modifier."};
 return {ok:false,reason:"Frontier proof is unavailable."};
}

export function primeFrontierBoard(save,encounters,now=Date.now()){
 const trials=normalizePrimeTrials(save?.primeTrials,now),frontier=frontierMask(save?.primeFrontier);
 const campaignCleared=Number.isSafeInteger(save?.stage)&&save.stage>(encounters?.length||10000);
 const trialsCleared=PRIME_TRIALS.every(trial=>(trials.clears[trial.id]||0)>0);
 let previousCleared=true;
 const hunts=PRIME_FRONTIER_HUNTS.map(hunt=>{
  const cleared=Boolean(frontier&huntBit(hunt.id)),proof=proofStatus(save,hunt.proof);
  const boardOpen=campaignCleared&&trialsCleared;
  const unlocked=boardOpen&&previousCleared&&(proof.ok||cleared);
  const reason=!campaignCleared?"Clear campaign stage 10,000 first.":!trialsCleared?"Clear all five Prime Trial ranks first.":!previousCleared?"Clear the previous Frontier Hunt first.":!proof.ok&&!cleared?proof.reason:null;
  previousCleared=cleared;
  return {...hunt,cleared,firstClear:!cleared,proofMet:proof.ok,unlocked,reason};
 });
 return {hunts,campaignCleared,trialsCleared,cleared:hunts.filter(h=>h.cleared).length,total:hunts.length,available:campaignCleared&&trialsCleared};
}

export function primeFrontierEncounter(id,encounters){
 const hunt=PRIME_FRONTIER_HUNTS.find(item=>item.id===id),source=hunt&&encounters?.[hunt.sourceStage-1];
 if(!hunt||!source)return null;
 return {...source,name:hunt.name,enemy:hunt.enemy,creature:hunt.creature||source.creature,mutation:hunt.mutation,boss:true,
  primeFrontier:{id:hunt.id,rank:hunt.rank,mechanic:hunt.mechanic,healthMultiplier:hunt.healthMultiplier,attackMultiplier:hunt.attackMultiplier}};
}

export function preparePrimeFrontier(save,id,encounters,now=Date.now()){
 if(retiredPartyConflict(save))return {ok:false,reason:'Return retired companions before starting this hunt.'};
 const hunt=PRIME_FRONTIER_HUNTS.find(item=>item.id===id);
 if(!hunt)return {ok:false,reason:"Unknown Prime Frontier Hunt."};
 const entry=primeFrontierBoard(save,encounters,now).hunts.find(item=>item.id===id);
 if(!entry?.unlocked)return {ok:false,reason:entry?.reason||"This Frontier Hunt is locked."};
 const stamina=settleStamina(save?.stamina,now);
 if(stamina.value<hunt.stamina)return {ok:false,reason:"Not enough stamina. This hunt requires "+hunt.stamina+"."};
 const encounter=primeFrontierEncounter(id,encounters);
 if(!encounter)return {ok:false,reason:"Prime Frontier encounter data is unavailable."};
 return {ok:true,hunt,encounter,firstClear:entry.firstClear};
}

export function beginPrimeFrontier(save,id,encounters,now=Date.now()){
 const ready=preparePrimeFrontier(save,id,encounters,now);
 if(!ready.ok)return ready;
 const stamina=spendStamina(save.stamina,ready.hunt.stamina,now);
 if(!stamina)return {ok:false,reason:"Not enough stamina. No resources were changed."};
 return {...ready,save:{...save,stamina}};
}

export function completePrimeFrontier(save,id,encounters,now=Date.now(),crew=save.formation||save.active){
 const hunt=PRIME_FRONTIER_HUNTS.find(item=>item.id===id);
 if(!hunt)return {ok:false,reason:"Unknown Prime Frontier Hunt."};
 const entry=primeFrontierBoard(save,encounters,now).hunts.find(item=>item.id===id);
 if(!entry?.unlocked)return {ok:false,reason:entry?.reason||"This Frontier Hunt is locked."};
 const frontier=frontierMask(save?.primeFrontier),bit=huntBit(id),firstClear=!(frontier&bit);
 const payout=firstClear?hunt.firstReward:zeroReward;
 return {ok:true,hunt,firstClear,reward:payout,save:recordCompanionDeed({...save,primeFrontier:frontier|bit,
  bones:(Number(save.bones)||0)+payout.bones,essence:(Number(save.essence)||0)+payout.essence,shards:(Number(save.shards)||0)+payout.shards},{kind:'frontier',sourceId:id+':'+now,target:hunt.name,crew,at:now})};
}

export async function launchPrimeFrontierHunt({id,save,encounters,party,lock,setBattlePreparing,setSave,setCombat,setPaused,showMessage,loadCombatEngine=()=>import("./combatV2.js")}){
 if(lock.current)return;
 lock.current=true;setBattlePreparing(true);
 try{
  const now=Date.now(),prepared=beginPrimeFrontier(save,id,encounters,now);
  if(!prepared.ok){showMessage(prepared.reason);return;}
  const engine=await loadCombatEngine(),initial=engine.createBattle(prepared.encounter,party,save);
  setSave(previous=>{const latest=beginPrimeFrontier(previous,id,encounters,now);return latest.ok?latest.save:previous;});
  setCombat({...initial,primeFrontierId:id,primeFrontierEncounter:prepared.encounter,autoNext:null});setPaused(false);
 }catch(error){showMessage(error.message||"Unable to start Prime Frontier Hunt");}
 finally{lock.current=false;setBattlePreparing(false);}
}

export function finishPrimeFrontierBattle({save,combat,progressed,encounters,setSave,setCombat,showMessage}){
 const completedAt=Date.now(),result=completePrimeFrontier(save,combat.primeFrontierId,encounters,completedAt,progressed.units.map(u=>u.id));
 if(!result.ok){showMessage(result.reason);setCombat({...progressed,autoNext:null});return false;}
 setSave(previous=>{const latest=completePrimeFrontier(previous,combat.primeFrontierId,encounters,completedAt,progressed.units.map(u=>u.id));return latest.ok?latest.save:previous;});
 const reward=result.reward,line=(result.firstClear?"FRONTIER TROPHY EARNED":"HUNT REPLAY · NO REWARD")+" · +"+money(reward.bones)+" Bones · +"+reward.essence+" Prime · +"+reward.shards+" Shards";
 setCombat({...progressed,feed:[...progressed.feed,line].slice(-8),autoNext:null,lootDrops:[],frontierReward:reward,frontierFirstClear:result.firstClear});
 showMessage("Prime Frontier Hunt cleared! "+line);return true;
}

