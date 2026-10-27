import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore,biomes,encounters} from "../src/game.js";
import {CHALLENGE_EXPEDITIONS,operationReview,dispatchOperation,startOperationNode,resolveOperationNode,extractOperation} from "../src/expeditionOperations.js";
import {normalizeChallengeExpeditions} from "../src/challengeExpeditionState.js";
import {finishOperationBattle} from "../src/operationsController.js";

function prepared(){const save=newSave(1000);save.stage=10001;save.idle.herbs=100;save.idle.stones=100;save.researchArchive={projects:{logistics:3,"guardian-studies":3,"ancient-studies":3}};return save;}
const review=(save,id,crew=["rex"],extra={})=>operationReview(save,{challengeId:id,biomeId:biomes[0].id,crew,...extra},{biomes,encounters});
function clearNodes(save,count){for(let i=0;i<count;i++){const id=save.operations.active.id,started=startOperationNode(save,id);assert.equal(started.ok,true);save=resolveOperationNode(started.save,id,true).save;}return save;}

test("old campaigns gain empty challenge records and completed records survive a save reload",()=>{
 const old={...newSave(1000),version:13,stage:5200,bones:23456};delete old.challengeExpeditions;
 const migrated=restore(old,2000);assert.equal(migrated.version,SAVE_FORMAT_VERSION);assert.equal(migrated.stage,5200);assert.equal(migrated.bones,23456);
 assert.equal(Object.values(migrated.challengeExpeditions.records).some(r=>r.attempts||r.cleared),false);
 const normalized=normalizeChallengeExpeditions({records:{"lone-tracker":{attempts:-10,bestCleared:Infinity,cleared:"yes"},unknown:{cleared:true}}});
 assert.equal(normalized.records["lone-tracker"].attempts,0);assert.equal(normalized.records["lone-tracker"].cleared,false);assert.equal(normalized.records.unknown,undefined);
});

test("all five contracts enforce stage, crew and equipped set rules",()=>{
 assert.equal(CHALLENGE_EXPEDITIONS.length,5);
 let save=prepared();assert.match(review(newSave(1000),"prime-circuit").reason,/stage/);
 assert.match(review(save,"lone-tracker",["rex","tri"]).reason,/exactly one/);
 assert.match(review(save,"herbivore-stand",["rex"]).reason,/herbivore/);
 assert.equal(review(save,"herbivore-stand",["tri"]).ok,true);
 save.dinos=save.dinos.map(d=>d.id==="rex"?{...d,prime:true,level:100}:d);
 assert.match(review(save,"prime-less-pursuit",["rex"]).reason,/active Prime/);
 assert.equal(review(save,"prime-less-pursuit",["tri","raptor"]).ok,true);
 save.inventory.items.push({uid:"test-set",baseId:"set-ironhide-2-fang",level:1});save.inventory.equipped.rex={fang:"test-set"};
 assert.match(review(save,"unarmoured-trail").reason,/set equipment/);
 assert.equal(review(save,"unarmoured-trail",["tri"]).ok,true);
 assert.match(review(save,"prime-circuit",["rex","tri","raptor"]).reason,/three active Prime/);
 save.dinos=save.dinos.map(d=>save.active.includes(d.id)?{...d,prime:true,level:100}:d);
 assert.equal(review(save,"prime-circuit",save.active).ok,true);
});

test("challenge routes are fixed across attempts, use the latest tier, and cannot gain an optional field-kit discount",()=>{
 const save=prepared(),first=review(save,"lone-tracker"),retry=review({...save,operations:{...save.operations,nextId:99}},"lone-tracker",["tri"],{supply:"field"});
 assert.equal(first.ok,true);assert.equal(retry.ok,true);assert.notEqual(first.review.token,retry.review.token);
 assert.deepEqual(first.review.nodes,retry.review.nodes);assert.equal(first.review.challengeSeed,retry.review.challengeSeed);
 assert.ok(first.review.nodes.every(n=>n.encounter.tier===10));assert.equal(retry.review.supply,"none");
});

test("dispatch rejects a changed challenge crew, freezes formation, and records attempts once",()=>{
 const save=prepared(),planned=review(save,"prime-less-pursuit",["tri","rex"]);
 assert.deepEqual(planned.review.snapshot.party.map(d=>d.id),["tri","rex"]);
 assert.deepEqual(planned.review.snapshot.save.formation,["tri","rex"]);
 const changed={...save,dinos:save.dinos.map(d=>d.id==="rex"?{...d,prime:true,level:100}:d)};
 assert.equal(dispatchOperation(changed,planned).ok,false);
 const sent=dispatchOperation(save,planned,2000);assert.equal(sent.ok,true);assert.equal(sent.save.challengeExpeditions.records["prime-less-pursuit"].attempts,1);
 assert.equal(dispatchOperation(sent.save,planned).ok,false);
});

test("partial extraction records progress but a medal needs all nodes and is credited only once",()=>{
 const original=prepared(),sent=dispatchOperation(original,review(original,"lone-tracker"),2000).save;
 const partial=extractOperation(clearNodes(sent,1),sent.operations.active.id);
 assert.equal(partial.save.challengeExpeditions.records["lone-tracker"].bestCleared,1);assert.equal(partial.save.challengeExpeditions.records["lone-tracker"].cleared,false);
 const next=dispatchOperation(partial.save,review(partial.save,"lone-tracker"),3000).save,cleared=clearNodes(next,3);
 assert.equal(cleared.challengeExpeditions.records["lone-tracker"].cleared,false);
 const extracted=extractOperation(cleared,cleared.operations.active.id);assert.equal(extracted.rewards.challenge.cleared,true);
 assert.equal(extracted.save.challengeExpeditions.records["lone-tracker"].cleared,true);assert.equal(extractOperation(extracted.save,cleared.operations.active.id).ok,false);
 const loaded=restore(JSON.parse(JSON.stringify(extracted.save)),4000);assert.deepEqual(loaded.challengeExpeditions,extracted.save.challengeExpeditions);
});

test("a live battle result secures the reviewed cargo without crediting campaign rewards",()=>{
 const original=prepared(),sent=dispatchOperation(original,review(original,"lone-tracker"),2000).save;
 let save=startOperationNode(sent,sent.operations.active.id).save,combat=null;
 const bones=save.bones,expected=save.operations.active.nodes[0].bones;
 finishOperationBattle(save,{operationId:save.operations.active.id},{victory:true,ended:true,feed:["VICTORY — rewards collected!"]},true,update=>{save=update(save);},value=>{combat=value;},()=>{});
 assert.equal(save.operations.active.status,"active");assert.equal(save.operations.active.cleared,1);assert.equal(save.bones,bones);
 assert.equal(combat.operationCargo.bones,expected);assert.equal(combat.feed.includes("VICTORY — rewards collected!"),false);assert.equal(combat.autoNext,null);
});
