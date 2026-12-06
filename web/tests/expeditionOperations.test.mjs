import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore,biomes,encounters} from "../src/game.js";
import {dispatchOperation,extractOperation,freshResearchArchive,normalizeOperations,operationReview,researchProject,resolveOperationNode,startOperationNode} from "../src/expeditionOperations.js";

const context={biomes,encounters};
const crew=save=>save.active.slice(0,2);
test("Guardian Outbreak pays the fixed first-clear reward once, after a full extraction",()=>{
 const start=Date.UTC(2026,10,27,14);
 const config={modifierId:"guardian-outbreak",biomeId:biomes[0].id,crew:["rex","tri"]};
 const plan=save=>operationReview(save,config,{...context,now:start});
 const send=save=>dispatchOperation(save,plan(save),start).save;
 const save={...newSave(start),stage:10};
 assert.equal(plan({...save,stage:1}).ok,false);
 assert.equal(plan(save).review.nodes.at(-1).encounter.boss,true);
 let current=send(save);
 function winNode(){
  const active=current.operations.active;
  const node=startOperationNode(current,active.id);
  assert.ok(node.ok,node.reason);
  current=resolveOperationNode(node.save,active.id,true,active.cleared,active.token).save;
 }
 function extract(){return extractOperation(current,current.operations.active.id);}
 winNode();
 const partial=extract();
 assert.ok(partial.ok,partial.reason);
 assert.equal(partial.rewards.outbreakBonus,undefined);
 current=send(partial.save);
 for(let i=0;i<3;i++)winNode();
 const first=extract();
 assert.ok(first.ok,first.reason);
 assert.equal(first.rewards.outbreakBonus,500);
 assert.equal(first.save.bones-current.bones,first.rewards.bones);
 current=send(restore(JSON.parse(JSON.stringify(first.save)),start));
 for(let i=0;i<3;i++)winNode();
 assert.equal(extract().rewards.outbreakBonus,undefined);
});
test("weekend Operations enforce the dispatch window and preserve frozen runs after expiry",()=>{
 const save=newSave(),day=86400000,epoch=Date.UTC(2026,10,6,14);
 for(const [modifierId,week,type] of [["regional-invasion",2,"hunt"],["special-operation",5,"escort"]]){
  const start=epoch+week*7*day,end=start+2*day;
  const config={modifierId,biomeId:biomes[0].id,crew:crew(save)};
  assert.equal(operationReview(save,config,{...context,now:start-1}).ok,false);
  const plan=operationReview(save,config,{...context,now:start});
  assert.ok(plan.ok,plan.reason);
  assert.equal(plan.review.type.id,type);
  assert.equal(dispatchOperation(save,plan,end).ok,false);
  assert.equal(dispatchOperation(save,plan,start+42*day).ok,false);
  const sent=dispatchOperation(save,plan,start);
  assert.ok(sent.ok,sent.reason);
  const reloaded=restore(JSON.parse(JSON.stringify(sent.save)),end);
  assert.equal(reloaded.operations.active.modifierId,modifierId);
  assert.ok(startOperationNode(reloaded,sent.save.operations.active.id).ok);
 }
});
function review(save,overrides={}){return operationReview(save,{typeId:"survey",biomeId:biomes[0].id,modifierId:"none",supply:"none",crew:crew(save),...overrides},context);}

test("schema 10 migration adds formation order without changing campaign progress",()=>{
 const old={...newSave(),version:9,stage:82,bones:731};delete old.operations;delete old.researchArchive;
 const loaded=restore(old,1000);
 assert.equal(loaded.version,SAVE_FORMAT_VERSION);assert.equal(loaded.stage,82);assert.equal(loaded.bones,731);
 assert.deepEqual(loaded.formation,loaded.active);
 assert.equal(loaded.operations.active,null);assert.equal(loaded.researchArchive.insight||0,0);
});

test("operation review rejects duplicate, away, and over-cap crews",()=>{
 const save=newSave(1000);
 assert.match(operationReview(save,{typeId:"survey",biomeId:biomes[0].id,crew:["rex","rex"]},context).reason,/one crew position/);
 assert.match(operationReview(save,{typeId:"survey",biomeId:biomes[0].id,crew:["rex","tri","raptor","rex"]},context).reason,/one to three/);
 save.missions={active:[{id:"mission-1",edition:1,missionId:"fernwood-foraging",members:["rex"],startedAt:1000,readyAt:901000,bonus:0}]};
 assert.match(operationReview(save,{typeId:"survey",biomeId:biomes[0].id,crew:["rex"]},context).reason,/assigned companion must return/);
});

test("dispatch revalidates stale supply tokens, reserves the selected kit, and freezes route snapshots",()=>{
 const save=newSave(1000);save.idle.herbs=2;
 const planned=review(save,{supply:"ration"});assert.equal(planned.ok,true);
 const stale={...save,idle:{...save.idle,herbs:1}};
 assert.match(dispatchOperation(stale,planned,2000).reason,/Review the operation again/);
 const sent=dispatchOperation(save,planned,2000);assert.equal(sent.ok,true);assert.equal(sent.save.idle.herbs,0);
 assert.equal(sent.save.operations.active.nodes.length,3);
 assert.ok(sent.save.operations.active.snapshot.party.length===2);
 assert.equal(sent.save.operations.active.nodes[0].encounter.global<=save.stage,true);
});

test("cleared operation cargo is atomic and credited only on extraction",()=>{
 const save=newSave(1000),planned=review(save),sent=dispatchOperation(save,planned,2000);
 assert.equal(sent.ok,true);const op=sent.save.operations.active,id=op.id;
 const started=startOperationNode(sent.save,id);assert.equal(started.ok,true);
 const cleared=resolveOperationNode(started.save,id,true);assert.equal(cleared.ok,true);
 assert.equal(cleared.save.operations.active.cleared,1);
 assert.equal(cleared.save.bones,save.bones);
 assert.equal(cleared.save.researchArchive.insight||0,0);
 const extracted=extractOperation(cleared.save,id);assert.equal(extracted.ok,true);
 assert.equal(extracted.save.bones,save.bones+extracted.rewards.bones);
 assert.equal(extracted.save.researchArchive.fossilCount,1);
 assert.ok(extracted.save.researchArchive.insight>=2);
 assert.equal(extractOperation(extracted.save,id).ok,false);
});

test("Prime Territory route mastery records only a fully cleared five-node Ancient Trail",()=>{
 const save=newSave(1000);save.stage=encounters.length+1;save.idle.herbs=1;save.idle.stones=1;
 save.researchArchive=freshResearchArchive();save.researchArchive.projects["ancient-studies"]=2;
 const config={typeId:"ancient-trail",biomeId:biomes[0].id,modifierId:"prime-territory",supply:"none",crew:["rex","tri","raptor"]};
 const planned=operationReview(save,config,context);assert.equal(planned.ok,true);
 const sent=dispatchOperation(save,planned,2000);assert.equal(sent.ok,true);
 let partial=sent.save;
 for(let index=0;index<2;index++){
  const started=startOperationNode(partial,partial.operations.active.id);partial=resolveOperationNode(started.save,partial.operations.active.id,true).save;
 }
 const recalled=extractOperation(partial,partial.operations.active.id);assert.equal(recalled.ok,true);
 assert.equal(recalled.save.operations.primeTerritoryAncientTrailClears,0);

 const fullDispatch=dispatchOperation(save,planned,3000);let full=fullDispatch.save;
 for(let index=0;index<5;index++){
  const started=startOperationNode(full,full.operations.active.id);full=resolveOperationNode(started.save,full.operations.active.id,true).save;
 }
 const extracted=extractOperation(full,full.operations.active.id);
 assert.equal(extracted.save.operations.primeTerritoryAncientTrailClears,1);
 assert.equal(extracted.save.operations.history.at(-1).modifierId,"prime-territory");
});

test("reloading during a node turns it into an extract-only interruption",()=>{
 const save=newSave(1000),sent=dispatchOperation(save,review(save),2000),started=startOperationNode(sent.save,sent.save.operations.active.id);
 const recovered=restore(JSON.parse(JSON.stringify(started.save)),3000).operations;
 assert.equal(started.save.operations.active.nodeStarted,true);
 assert.equal(recovered.active.status,"interrupted");assert.equal(recovered.active.nodeStarted,false);
 assert.equal(recovered.active.cleared,0);
});

test("Research Insight unlocks the five-node Deep Route",()=>{
 const save=newSave(1000);save.researchArchive={...freshResearchArchive(),insight:5};
 const upgrade=researchProject(save,"logistics");assert.equal(upgrade.ok,true);assert.equal(upgrade.level,1);
 const deep=review(upgrade.save,{typeId:"deep-route"});assert.equal(deep.ok,true);assert.equal(deep.review.nodes.length,5);
});

test('Survey Camp Expeditions require local clears and Logistics I, and reward a completed return once',()=>{
 const save={...newSave(0),stage:11};
 const plan=state=>operationReview(state,{typeId:'camp-expedition',biomeId:biomes[0].id,crew:crew(state)},context);
 assert.match(plan(save).reason,/Logistics I/);
 save.researchArchive=freshResearchArchive(); save.researchArchive.projects.logistics=1;
 assert.match(plan({...save,stage:10}).reason,/ten stages/);
 const planned=plan(save);
 assert.ok(planned.ok,planned.reason);
 assert.equal(planned.review.nodes.length,2);
 let current=dispatchOperation(save,planned,0).save;
 current=restore(JSON.parse(JSON.stringify(current)),0);
 for(let i=0;i<2;i++){
  const active=current.operations.active;
  const started=startOperationNode(current,active.id);
  assert.ok(started.ok,started.reason);
  current=resolveOperationNode(started.save,active.id,true,active.cleared,active.token).save;
 }
 const id=current.operations.active.id;
 const returned=extractOperation(current,id);
 assert.ok(returned.ok,returned.reason);
 assert.equal(returned.rewards.fossils,2);
 assert.equal(returned.save.regionalResearch.records[biomes[0].id].points,1);
 assert.equal(extractOperation(returned.save,id).ok,false);
});
