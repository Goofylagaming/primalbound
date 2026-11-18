import {recordCompanionDeed} from "./companionChronicle.js";
import {encounters,biomes,speciesForDino} from './game.js';
import {ANCIENT_HUNTS,ancientHuntOf} from './ancientHuntCatalog.js';
import {freshAncientHunts} from './ancientHuntState.js';
import {dungeonCrewSnapshot} from './dungeonRuns.js';
import {formationOrder} from './packPresets.js';
import {missionAwayIds} from './missionState.js';
import {settleStamina,spendStamina} from './progressionState.js';
import {createBattle} from './combatV2.js';
export {ANCIENT_HUNTS};
const clone=value=>JSON.parse(JSON.stringify(value));
const hash=value=>{let h=2166136261;for(const char of value){h^=char.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0).toString(36);};
const stateOf=save=>save.ancientHunts||freshAncientHunts();
export function ancientFossilCount(save){return Object.entries(save.researchArchive?.fossils||{}).reduce((total,[id,record])=>total+(speciesForDino({id})?['skull','vertebra','limb','rare-specimen'].filter(piece=>Number.isSafeInteger(record?.[piece])&&record[piece]>0).length:0),0);}
export function ancientRequirements(save,id){
 const hunt=ancientHuntOf(id);if(!hunt)return {ok:false,reason:'Unknown Ancient Hunt.',checks:[]};
 const regionName=biomes.find(b=>b.id===hunt.biomeId)?.name||'this region';
 const r=stateOf(save).records[id],fossils=ancientFossilCount(save),research=save.researchArchive?.projects?.['ancient-studies']||0;
 const checks=[{id:'survey',ok:r.surveyed,label:'Fully extract a Survey or Recover operation in '+regionName+'.'},
  {id:'research',ok:research>=hunt.research,label:'Ancient Studies level '+hunt.research+'.'},
  {id:'fossils',ok:fossils>=hunt.fossils,label:hunt.fossils+' unique fossil fragments ('+fossils+' found).'},
  {id:'trail',ok:r.trails>0,label:'Fully extract an Ancient Trail in '+regionName+'.'},
  {id:'stage',ok:Number.isSafeInteger(save.stage)&&save.stage>=hunt.minStage,label:'Clear campaign stage '+(hunt.minStage-1)+'.'}];
 return {ok:checks.every(c=>c.ok),reason:checks.find(c=>!c.ok)?.label||'',checks,hunt,record:r};
}
export function analyzeAncient(save,id){
 const gate=ancientRequirements(save,id);if(!gate.ok)return gate;
 if(gate.record.analyzed)return {ok:false,reason:'This Ancient weakness has already been analyzed.'};
 const insight=save.researchArchive?.insight;
 if(!Number.isSafeInteger(insight)||insight<gate.hunt.analysisCost)return {ok:false,reason:'Analysis requires '+gate.hunt.analysisCost+' Research Insight.'};
 const state=stateOf(save);return {ok:true,save:{...save,researchArchive:{...save.researchArchive,insight:insight-gate.hunt.analysisCost},ancientHunts:{...state,records:{...state.records,[id]:{...gate.record,analyzed:true}}}}};
}
export function ancientEncounter(id){
 const hunt=ancientHuntOf(id);if(!hunt)return null;
 const source=encounters[hunt.minStage-2];
 return {...source,biome:biomes.findIndex(b=>b.id===hunt.biomeId),name:hunt.name,enemy:hunt.name,creature:hunt.creature,power:Math.round(source.power*.5),boss:true,finalGuardian:true,
  mutation:undefined,milestone:{id:'ancient',label:'Ancient Hunt',mechanic:hunt.mechanic},
  ancient:{id,mechanic:hunt.mechanic,healthMultiplier:hunt.health,attackMultiplier:.75},reward:0,essence:0,shards:0,firstClear:{bones:0,essence:0,shards:0}};
}
function snapshotOf(save){const crew=formationOrder(save);if(!Array.isArray(save.active)||save.active.length<1||save.active.length>3||new Set(save.active).size!==save.active.length)return null;return dungeonCrewSnapshot({...save,formation:crew});}
function token(save,id,snapshot){return hash(JSON.stringify({id,snapshot,stamina:save.stamina,record:stateOf(save).records[id],nextId:stateOf(save).nextId}));}
export function reviewAncientHunt(save,id,now=Date.now()){
 if(!Number.isSafeInteger(now)||now<0)return {ok:false,reason:'Invalid hunt clock.'};
 const gate=ancientRequirements(save,id);if(!gate.ok)return gate;
 if(!gate.record.analyzed)return {ok:false,reason:'Analyze this Ancient weakness before the hunt.'};
 if(stateOf(save).active)return {ok:false,reason:'Finish or abandon your current Ancient Hunt first.'};
 const snapshot=snapshotOf(save);if(!snapshot)return {ok:false,reason:'Choose one to three different owned companions.'};
 if(snapshot.crew.some(member=>missionAwayIds(save).has(member)))return {ok:false,reason:'A selected companion must return from its Sanctuary Mission first.'};
 try{const raw=createBattle(ancientEncounter(id),snapshot.crew.map(member=>save.dinos.find(d=>d.id===member)),{...save,missions:{active:[]}});if(raw.units.some(u=>!Number.isFinite(u.attack)||!Number.isFinite(u.max)))throw Error();}catch{return {ok:false,reason:'This hunt pack has invalid combat statistics.'};}
 if(settleStamina(save.stamina,now).value<gate.hunt.stamina)return {ok:false,reason:'This hunt requires '+gate.hunt.stamina+' stamina.'};
 const firstClear=gate.record.clears===0,source=encounters[gate.hunt.minStage-2],reward={bones:Math.round(source.reward*(firstClear?1.5:.25)),essence:firstClear?Math.max(1,Math.round(source.essence*.5)):0,insight:firstClear?gate.hunt.insight:gate.record.clears<=5?1:0};
 return {ok:true,review:{targetId:id,token:token(save,id,snapshot),snapshot,encounter:ancientEncounter(id),firstClear,reward}};
}
export function beginAncientHunt(save,planned,now=Date.now()){
 if(!planned?.ok||!planned.review)return {ok:false,reason:'Review this Ancient Hunt before entering.'};
 const r=planned.review,latest=reviewAncientHunt(save,r.targetId,now);
 if(!latest.ok)return latest;
 if(latest.review.token!==r.token)return {ok:false,reason:'Your crew, resources or hunt records changed. Review the hunt again.'};
 const state=stateOf(save);if(state.nextId>=Number.MAX_SAFE_INTEGER)return {ok:false,reason:'The hunt counter cannot advance safely.'};
 const hunt=ancientHuntOf(r.targetId),stamina=spendStamina(save.stamina,hunt.stamina,now);if(!stamina)return {ok:false,reason:'Not enough stamina. Nothing changed.'};
 const active={id:'ancient-'+state.nextId.toString(36)+'-'+Math.floor(now).toString(36)+'-'+r.token,targetId:r.targetId,snapshot:clone(latest.review.snapshot),encounter:clone(latest.review.encounter),reward:{...latest.review.reward},firstClear:latest.review.firstClear,recordClearsAtEntry:state.records[r.targetId].clears,status:'prepared',startedAt:now};
 return {ok:true,run:active,save:{...save,stamina,ancientHunts:{...state,nextId:state.nextId+1,active,lastResult:null,records:{...state.records,[hunt.id]:{...state.records[hunt.id],attempts:Math.min(1000000,state.records[hunt.id].attempts+1)}}}}};
}
export function startAncientBattle(save,id){
 const run=stateOf(save).active;if(!run||run.id!==id||run.status!=='prepared')return {ok:false,reason:'This Ancient Hunt is not ready.'};
 if(run.snapshot.crew.some(member=>missionAwayIds(save).has(member)))return {ok:false,reason:'An Ancient Hunt crew member is away on a Sanctuary Mission.'};
 const initial=createBattle(run.encounter,run.snapshot.party,run.snapshot.save);
 return {ok:true,battle:{...initial,ancientRunId:id,ancientEncounter:run.encounter,ancientParty:run.snapshot.party,autoNext:null},save:{...save,ancientHunts:{...stateOf(save),active:{...run,status:'fighting'}}}};
}
export function resolveAncientBattle(save,id,battle){
 const state=stateOf(save),run=state.active;
 if(!run||run.id!==id||run.status!=='fighting'||battle?.ancientRunId!==id||!battle.ended)return {ok:false,reason:'This Ancient Hunt result is stale.'};
 if(!Array.isArray(battle.units)||battle.units.length!==run.snapshot.crew.length||battle.units.some((u,i)=>u.id!==run.snapshot.crew[i]||!Number.isFinite(u.hp)||u.hp<0))return {ok:false,reason:'Invalid Ancient Hunt crew result.'};
 const won=battle.victory===true&&battle.enemyHP===0&&battle.units.some(u=>u.hp>0);
 return {ok:true,won,save:{...save,ancientHunts:{...state,active:{...run,status:won?'ready':'failed'}}}};
}
export function collectAncientHunt(save,id,now=Date.now()){
 const state=stateOf(save),run=state.active;if(!run||run.id!==id||run.status==='fighting')return {ok:false,reason:'Finish the hunt battle before collecting.'};
 const victory=run.status==='ready';if(victory&&run.recordClearsAtEntry!==state.records[run.targetId].clears)return {ok:false,reason:'Hunt clear records changed. Your rewards are still held.'};
 const firstClear=victory&&run.firstClear&&state.records[run.targetId].clears===0;
 const reward=victory?run.reward:{bones:0,essence:0,insight:0},insight=save.researchArchive?.insight??0;
 if(!Number.isSafeInteger(save.bones)||!Number.isSafeInteger(save.essence)||!Number.isSafeInteger(insight)||save.bones<0||save.essence<0||insight<0||!Number.isSafeInteger(save.bones+reward.bones)||!Number.isSafeInteger(save.essence+reward.essence)||insight+reward.insight>999999)return {ok:false,reason:'Hunt rewards cannot fit safely. Your cargo is still held.'};
 const report={runId:id,targetId:run.targetId,victory,firstClear,reward:{...reward},finishedAt:now};
 return {ok:true,report,save:recordCompanionDeed({...save,bones:save.bones+reward.bones,essence:save.essence+reward.essence,researchArchive:{...save.researchArchive,insight:insight+reward.insight},ancientHunts:{...state,active:null,lastResult:report,records:{...state.records,[run.targetId]:{...state.records[run.targetId],clears:Math.min(1000000,state.records[run.targetId].clears+(victory?1:0))}}}},{kind:victory?'ancients':null,bonded:true,sourceId:run.id,target:ancientHuntOf(run.targetId).name,crew:run.snapshot.crew,at:now})};
}
