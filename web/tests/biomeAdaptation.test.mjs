import {SAVE_FORMAT_VERSION as CURRENT_FORMAT} from '../src/saveVersion.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,biomes,encounters,species,speciesForDino} from '../src/game.js';
import {biomeHazard,BIOME_HAZARDS,BIOME_HAZARD_IDS,biomeAdaptationModifier,validateBiomeAdaptation} from '../src/biomeAdaptation.js';
import {operationReview,dispatchOperation,startOperationNode,resolveOperationNode,extractOperation} from '../src/expeditionOperations.js';
import {encodeSave} from '../src/saveEncoding.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=1794264000000;
const config={typeId:'explore',modifierId:'biome-adaptation',biomeId:biomes[0].id,crew:['rex','tri','raptor'],supply:'none'};
function fresh(){const s=newSave(now);s.stage=10001;s.idle.herbs=100;s.idle.stones=100;s.researchArchive.projects={biology:0,logistics:3,craftsmanship:3,'guardian-studies':3,'ancient-studies':3};return s;}
function review(s,c=config){return operationReview(s,c,{biomes,encounters,now});}
function dispatched(s=fresh(),c=config){const r=dispatchOperation(s,review(s,c),now);assert.equal(r.ok,true,r.reason);return r.save;}
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
function freeze(v){if(v&&typeof v==='object'){Object.freeze(v);Object.values(v).forEach(freeze);}return v;}
test('every region has an explicit canonical hazard and the catalog is immutable',()=>{
 assert.deepEqual(Object.keys(BIOME_HAZARD_IDS).sort(),biomes.map(b=>b.id).sort());assert.equal(BIOME_HAZARDS.length,5);
 assert.ok(Object.isFrozen(BIOME_HAZARDS)&&BIOME_HAZARDS.every(Object.isFrozen));
 for(const id of ['__proto__','constructor','unknown',undefined])assert.equal(biomeHazard(id),null);
});
for(const biome of biomes)test(biome.name+' hazard applies exact counters, costs and canonical battle encounters',()=>{
 const s=fresh(),h=biomeHazard(biome.id),counter=species.find(sp=>sp.role===h.counterRole),neutral=species.find(sp=>sp.role!==h.counterRole);
 s.dinos.find(d=>d.id===counter.id).owned=true;s.dinos.find(d=>d.id===neutral.id).owned=true;
 for(const role of [false,true])for(const kit of [false,true]){
  const c={...config,biomeId:biome.id,crew:[role?counter.id:neutral.id],supply:kit?h.counterKit:'none'},before=JSON.stringify(s);
  const planned=review(freeze(structuredClone(s)),c);assert.equal(planned.ok,true,planned.reason);
  const m=planned.review.modifier,t=m.biomeAdaptation;
  assert.equal(t.roleCounter,role);assert.equal(t.kitCounter,kit);assert.equal(t.threatPercent,h.threatPercent-(role?4:0)-(kit?4:0));
  for(const node of planned.review.nodes){const source=encounters.find(e=>e.global===node.encounter.global);assert.ok(source);assert.equal(node.encounter.biome,biomes.indexOf(biome));assert.equal(node.encounter.power,Math.max(1,Math.round(source.power*planned.review.type.modifier*m.power*(c.supply==='field'?.94:1))));}
  const deployed=dispatchOperation(s,planned,now);assert.equal(deployed.ok,true,deployed.reason);assert.equal(deployed.save.idle.herbs,s.idle.herbs-planned.review.costs.herbs);assert.equal(deployed.save.idle.stones,s.idle.stones-planned.review.costs.stones);
  const started=startOperationNode(deployed.save,deployed.save.operations.active.id);assert.equal(started.ok,true,started.reason);assert.deepEqual(started.encounter,planned.review.nodes[0].encounter);assert.equal(JSON.stringify(s),before);
 }
});
test('duplicate counter roles do not stack and unknown roles cannot earn relief',()=>{
 const a=biomeAdaptationModifier(biomes[0].id,[{role:'Scout'}],'survey',d=>d);
 const b=biomeAdaptationModifier(biomes[0].id,[{role:'Scout'},{role:'Scout'},{role:'Scout'}],'survey',d=>d);
 assert.deepEqual(a,b);assert.equal(a.biomeAdaptation.threatPercent,8);
 assert.equal(biomeAdaptationModifier(biomes[0].id,[{}],'none',()=>null).biomeAdaptation.threatPercent,16);
 for(const args of [['missing',[],'none',x=>x],[biomes[0].id,null,'none',x=>x],[biomes[0].id,[],'bad-kit',x=>x]])assert.equal(biomeAdaptationModifier(...args),null);
});
test('ordinary W70 routes remain unmarked and reward-free until extraction',()=>{
 const s=dispatched(fresh(),{...config,modifierId:'none'}),op=s.operations.active;
 assert.equal(op.biomeAdaptation,undefined);assert.ok(!op.token.startsWith('biome-v1-'));assert.equal(validateBiomeAdaptation(op,speciesForDino).ok,true);
 assert.equal(startOperationNode(s,op.id).ok,true);assert.equal(extractOperation(s,op.id).rewards.bones,0);
});
test('challenge, unavailable region, invalid kit and insufficient resources cannot dispatch',()=>{
 const s=fresh();assert.equal(review(s,{...config,challengeId:'lone-tracker',crew:['rex']}).ok,false);
 assert.equal(review(s,{...config,biomeId:'__proto__'}).ok,false);assert.equal(review(s,{...config,supply:'imaginary'}).ok,false);
 s.idle.herbs=0;assert.equal(review(s).ok,false);s.idle.herbs=100;s.researchArchive.projects.craftsmanship=0;
 assert.equal(review(s,{...config,supply:'field'}).ok,false);
});
test('stale crew, supplies or altered preview are rejected without partial spending',()=>{
 const original=fresh(),r=review(original);const s=structuredClone(original);s.idle.herbs--;
 assert.equal(dispatchOperation(s,r,now).ok,false);assert.equal(s.idle.herbs,original.idle.herbs-1);
 for(const mutate of [x=>x.review.modifier.power=1,x=>x.review.modifier.biomeAdaptation.kitCounter=true,x=>x.review.nodes[0].bones++,x=>x.review.costs.herbs=0]){const altered=structuredClone(r);mutate(altered);assert.equal(dispatchOperation(original,altered,now).ok,false);}
});
test('raw, compact and reordered JSON keep frozen hazards with format 32',()=>{
 const s=dispatched(),op=s.operations.active;
 for(const raw of [s,encodeSave(s),stable(s)]){
  assert.equal(validateCloudSave(raw),null);const loaded=restore(JSON.parse(JSON.stringify(raw)),now);
  assert.equal(loaded.version,CURRENT_FORMAT);assert.deepEqual(loaded.operations.active,op);assert.equal(startOperationNode(loaded,op.id).ok,true);
 }
});
test('later progression and supply changes never reprice a held biome expedition',()=>{
 const s=dispatched(),op=structuredClone(s.operations.active);s.stage=1;s.idle.herbs=0;s.idle.stones=0;s.researchArchive.projects={};s.dinos.forEach(d=>d.level++);
 assert.deepEqual(startOperationNode(s,op.id).encounter,op.nodes[0].encounter);assert.deepEqual(s.operations.active,op);
});
for(const [name,mutate] of Object.entries({
 'deleted receipt':op=>delete op.biomeAdaptation,
 'changed counter':op=>op.biomeAdaptation.roleCounter=!op.biomeAdaptation.roleCounter,
 'changed encounter':op=>op.nodes[0].encounter.power++,
 'changed cargo amount':op=>op.nodes[0].bones++,
 'changed frozen crew':op=>op.snapshot.party[0].level++,
 'changed supply kit':op=>op.supply='field',
 'changed modifier':op=>op.modifierId='none',
 'unknown receipt field':op=>op.biomeAdaptation.extra=true,
 'invalid completion':op=>op.status='ready',
 'forged cargo':op=>{op.cleared=1;op.cargo=[{...op.nodes[0],bones:999999}];}
}))test(name+' cannot start, settle, extract or overwrite cloud data',()=>{
 const s=dispatched();mutate(s.operations.active);const op=s.operations.active,before=JSON.stringify(s);
 assert.equal(startOperationNode(s,op.id).ok,false);assert.equal(extractOperation(s,op.id).ok,false);assert.notEqual(validateCloudSave(s),null);
 op.nodeStarted=true;assert.equal(resolveOperationNode(s,op.id,true,op.cleared,op.token).ok,false);op.nodeStarted=false;assert.equal(JSON.stringify(s),before);
});
test('each cleared encounter pays once; retreat and repeated extraction do not pay projected totals',()=>{
 const original=fresh();let s=dispatched(original);const op=s.operations.active;
 s=startOperationNode(s,op.id).save;s=resolveOperationNode(s,op.id,true,0,op.token).save;
 assert.equal(s.bones,original.bones);const collected=extractOperation(s,op.id);assert.equal(collected.ok,true,collected.reason);
 assert.equal(collected.rewards.bones,op.nodes[0].bones);assert.equal(collected.rewards.fossils,1);assert.equal(extractOperation(collected.save,op.id).ok,false);
});
test('pack bonds coexist with biome receipts through all encounters and JSON reloads',()=>{
 const original=fresh();original.packBonds={version:1,members:['rex','tri'],pairs:'I'};
 // Eight recorded ventures use the existing compact pair representation.
 let s=dispatched(original),op=s.operations.active;assert.ok(op.packBond);
 for(let i=0;i<op.nodes.length;i++){s=startOperationNode(s,op.id).save;const result=resolveOperationNode(s,op.id,true,i,op.token);assert.equal(result.ok,true,result.reason);s=restore(JSON.parse(JSON.stringify(result.save)),now);}
 const out=extractOperation(s,op.id);assert.equal(out.ok,true,out.reason);assert.equal(out.rewards.bones,op.nodes.reduce((n,x)=>n+x.bones,0));
});
