import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,species} from '../src/game.js';
import {breedingPlan,breedEgg,GENES,BREED_COST_BONES,BREED_COST_HERBS,BREED_COOLDOWN_MS} from '../src/breeding.js';
const now=Date.UTC(2026,9,21,12);
function fresh(level=25){const s=newSave(now);s.bones=10000;s.idle.herbs=100;s.dinos=s.dinos.map(d=>({...d,level}));return s;}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
test('breeding preview is pure and makes no random draws',()=>{
 const s=fresh(),before=JSON.stringify(s),random=Math.random;let calls=0;
 Math.random=()=>{calls++;return .5};
 try{const p=breedingPlan(s,'rex','raptor',species,now);assert.equal(p.ok,true);assert.equal(p.hasForecast,true);}finally{Math.random=random;}
 assert.equal(calls,0);assert.equal(JSON.stringify(s),before);
});
test('distinct same-diet parents have the actual 50/50 species outcomes',()=>{
 const p=breedingPlan(fresh(),'rex','raptor',species,now);
 assert.deepEqual(p.speciesOutcomes.map(s=>[s.id,s.chance]),[['rex',.5],['raptor',.5]]);
});
test('two distinct individuals of the same species show 100%, not duplicate 50% rows',()=>{
 const s=fresh();s.dinos.push({...s.dinos.find(d=>d.id==='rex'),id:'bred-copy',speciesId:'rex',generation:2});
 const p=breedingPlan(s,'rex','bred-copy',species,now);
 assert.deepEqual(p.speciesOutcomes.map(s=>[s.id,s.chance]),[['rex',1]]);assert.equal(p.generation,3);
});
test('two carnivore default genes stack to 16% Attack and no Health bonus',()=>{
 const p=breedingPlan(fresh(),'rex','raptor',species,now);assert.equal(p.geneOutcomes.length,1);
 assert.deepEqual(p.geneOutcomes[0].genes,['apex','apex']);close(p.geneOutcomes[0].bonus.attack,1.16);close(p.geneOutcomes[0].chance,1);
 assert.equal(p.geneOutcomes[0].bonus.hp,1);
});
test('inherited gene pool probabilities combine equivalent unordered pairs exactly',()=>{
 const s=fresh();s.dinos.find(d=>d.id==='rex').genes=['apex','shell'];s.dinos.find(d=>d.id==='raptor').genes=['shell','apex'];
 const p=breedingPlan(s,'rex','raptor',species,now),map=Object.fromEntries(p.geneOutcomes.map(o=>[o.genes.join('|'),o.chance]));
 assert.deepEqual(map,{'apex|shell':.5,'apex|apex':.25,'shell|shell':.25});close(Object.values(map).reduce((a,b)=>a+b,0),1);
});
test('duplicate genes retain their exact selection weight',()=>{
 const s=fresh();s.dinos.find(d=>d.id==='rex').genes=['apex','apex'];s.dinos.find(d=>d.id==='raptor').genes=['adapt','shell'];
 const p=breedingPlan(s,'rex','raptor',species,now);assert.equal(p.geneOutcomes.length,2);assert.ok(p.geneOutcomes.every(o=>o.chance===.5));
});
test('parental mutation weighting matches the existing 28% inherit roll',()=>{
 const s=fresh();s.dinos.find(d=>d.id==='rex').mutations=['feral','hardy'];s.dinos.find(d=>d.id==='raptor').mutations=['feral'];
 const p=breedingPlan(s,'rex','raptor',species,now);close(p.noMutationChance,.72);
 close(p.mutations.find(m=>m.id==='feral').chance,.28*2/3);close(p.mutations.find(m=>m.id==='hardy').chance,.28/3);
 close(p.noMutationChance+p.mutations.reduce((n,m)=>n+m.chance,0),1);
});
test('no parent mutations means no inherited mutation, not a misleading 28% chance',()=>{
 const p=breedingPlan(fresh(),'rex','raptor',species,now);assert.equal(p.noMutationChance,1);assert.deepEqual(p.mutations,[]);
});
test('exact incubation and costs match the real egg at each growth milestone',()=>{
 for(const [growth,minutes] of [[25,40],[50,35],[75,30],[100,25]]){
  const s=fresh(growth),p=breedingPlan(s,'rex','raptor',species,now),r=breedEgg(s,'rex','raptor',species,now,()=>.2);
  assert.equal(p.duration,minutes*60000);assert.equal(r.egg.readyAt,p.readyAt);
  assert.equal(s.bones-r.save.bones,p.cost.bones);assert.equal(s.idle.herbs-r.save.idle.herbs,p.cost.herbs);
  assert.equal(p.cost.bones,BREED_COST_BONES);assert.equal(p.cost.herbs,BREED_COST_HERBS);assert.equal(p.restMs,BREED_COOLDOWN_MS);
 }
});
test('growth, cooldown and affordability blockers still allow a non-spending outcome preview',()=>{
 const s=fresh(1);s.bones=0;s.idle.herbs=0;s.hatchery.cooldowns.rex=now+1000;
 const p=breedingPlan(s,'rex','raptor',species,now);assert.equal(p.ok,false);assert.equal(p.hasForecast,true);assert.equal(p.issues.length,4);
 assert.equal(breedEgg(s,'rex','raptor',species,now).reason,p.reason);
});
test('incompatible, identical and unowned parents fail in preview and real action alike',()=>{
 for(const [a,b] of [['rex','tri'],['rex','rex'],['missing','raptor'],['stego','tri']]){
  const s=fresh(),p=breedingPlan(s,a,b,species,now),r=breedEgg(s,a,b,species,now);
  assert.equal(p.ok,false);assert.equal(r.ok,false);assert.equal(p.reason,r.reason);
 }
});
test('capacity and parental cooldown errors match the action without modifying eggs',()=>{
 const s=fresh();s.hatchery.eggs=[{id:'egg-a'},{id:'egg-b'}];s.hatchery.cooldowns.rex=now+1000;
 const before=JSON.stringify(s),p=breedingPlan(s,'rex','raptor',species,now),r=breedEgg(s,'rex','raptor',species,now);
 assert.equal(p.ok,false);assert.equal(p.reason,r.reason);assert.equal(JSON.stringify(s),before);
});
test('all generated gene combinations belong to the shown preview distribution',()=>{
 const s=fresh();s.dinos.find(d=>d.id==='rex').genes=['apex','shell'];s.dinos.find(d=>d.id==='raptor').genes=['shell','adapt'];
 const p=breedingPlan(s,'rex','raptor',species,now),keys=new Set(p.geneOutcomes.map(o=>o.genes.join('|')));
 for(const a of [.1,.9])for(const b of [.1,.9])for(const c of [.1,.9]){
  const sequence=[a,b,c];const r=breedEgg(s,'rex','raptor',species,now,()=>sequence.shift()??.9);
  assert.ok(keys.has(r.egg.genes.slice().sort().join('|')));assert.ok(p.speciesOutcomes.some(x=>x.id===r.egg.speciesId));
 }
});
test('generation preview uses the higher parent and respects the generation-20 cap',()=>{
 const s=fresh();s.dinos.find(d=>d.id==='rex').generation=20;
 const p=breedingPlan(s,'rex','raptor',species,now),r=breedEgg(s,'rex','raptor',species,now,()=>.2);
 assert.equal(p.generation,20);assert.equal(r.egg.generation,p.generation);
});
