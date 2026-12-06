import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {newSave} from '../src/game.js';
import {frontierPreparation} from '../src/primePreparation.js';
import {trainingPlan} from '../src/trainingPlanner.js';
import {PRIME_TRIALS} from '../src/primeTrials.js';
import {HYBRID_SPECIES} from '../src/genetics.js';
import {togglePackMember} from '../src/packPresets.js';
import {SET_EQUIPMENT} from '../src/equipmentSets.js';
import {equipGear} from '../src/equipment.js';
import * as catalog from '../src/operationPlanningCatalog.js';
import * as operations from '../src/expeditionOperations.js';
const now=Date.UTC(2026,9,30,5),step=(save,id)=>frontierPreparation(save,now).steps.find(s=>s.id===id);
const late=()=>{const s=newSave(now);s.stage=10001;s.primeTrials.clears=Object.fromEntries(PRIME_TRIALS.map(t=>[t.id,1]));return s;};

test('fresh preparation preserves save data and uses the actual read-only training budget',()=>{
 const s=newSave(now),before=structuredClone(s),view=frontierPreparation(s,now),training=view.steps.find(s=>s.id==='growth').training;
 assert.equal(view.next,'campaign');assert.equal(view.steps.length,9);assert.equal(view.completed,0);
 assert.equal(training.bones,trainingPlan(s,training.id,125,now).bones);assert.equal(training.essence,10);assert.ok(training.gates.length>0);assert.deepEqual(s,before);
});
test('Growth proof follows active membership rather than an owned off-party Prime',()=>{
 let s=late();const rex=s.dinos.find(d=>d.id==='rex');Object.assign(rex,{level:100,prime:true,primeGrowth:25});assert.equal(step(s,'growth').complete,true);
 s=togglePackMember(s,'rex').save;assert.equal(step(s,'growth').complete,false);
});
test('three loose set items become proof only when equipped on an active companion',()=>{
 let s=late();const first=SET_EQUIPMENT[0].setId,items=SET_EQUIPMENT.filter(i=>i.setId===first).slice(0,3).map((d,i)=>({uid:'guide-set-'+i,baseId:d.id,level:1,obtainedAt:now}));assert.equal(items.length,3);s.inventory.items.push(...items);
 assert.equal(step(s,'set').complete,false);for(const item of items){const r=equipGear(s,'rex',item.uid);assert.equal(r.ok,true);s=r.save;}assert.equal(step(s,'set').complete,true);
});
test('hybrid ownership, deployment and current blueprint budget remain distinct',()=>{
 let s=late();const h=HYBRID_SPECIES[0],row=step(s,'hybrid');assert.deepEqual(row.hybrid.cost,{dna:6,shards:20,bones:120000});assert.equal(row.destination,'genetics');
 s.dinos.find(d=>d.id===h.id).owned=true;assert.equal(step(s,'hybrid').complete,false);assert.equal(step(s,'hybrid').destination,'roster');
 s=togglePackMember(s,'raptor').save;s=togglePackMember(s,h.id).save;assert.equal(step(s,'hybrid').complete,true);
});
test('research and route budgets use current canonical prices and uncollected work earns no proof',()=>{
 const s=late();assert.equal(step(s,'research').research.cost,26);s.researchArchive={insight:7,projects:{'ancient-studies':1}};
 assert.deepEqual(step(s,'research').research,{cost:18,available:7,shortfall:11});s.researchArchive.projects['ancient-studies']=2;assert.equal(step(s,'research').complete,true);
 assert.deepEqual(step(s,'trail').supplies,{herbs:1,stones:1,herbsShortfall:1,stonesShortfall:1});s.operations.active={typeId:'ancient-trail',modifierId:'prime-territory',cleared:5,status:'ready'};assert.equal(step(s,'trail').complete,false);
});
test('permanent trophies retain completed preparation when equipment and team change',()=>{
 const s=late();s.primeFrontier=31;const before=structuredClone(s),view=frontierPreparation(s,now);assert.equal(view.completed,9);assert.deepEqual(s,before);
});
test('shared operation planning catalog preserves the frozen pre-extraction values and exports',async()=>{
 const before=JSON.parse((await readFile(new URL('./fixtures/operationPlanningCatalog-b75.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''));
 for(const key of['OPERATION_TYPES','OPERATION_MODIFIERS','RESEARCH_BRANCHES']){const legacy=key==='OPERATION_TYPES'?catalog[key].filter(type=>type.id!=='camp-expedition'):catalog[key];assert.deepEqual(legacy,before[key]);assert.equal(catalog[key],operations[key]);}
});

test('the first hunt needs three roles and a fully grown Prime, not just later proof items',()=>{
 const s=late(),rex=s.dinos.find(d=>d.id==='rex');Object.assign(rex,{level:75,prime:true});assert.equal(step(s,'team').complete,false);
 rex.level=100;assert.equal(step(s,'team').complete,true);s.formation=s.formation.slice(0,2);assert.equal(step(s,'team').complete,false);
});
