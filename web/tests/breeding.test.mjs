import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore,species,speciesForDino,biomes} from "../src/game.js";
import {combatPower,mutationBonus} from '../src/endgame.js';
import {acquireMutation} from '../src/mutationActions.js';
import {growthPercent} from '../src/growth.js';
import {trainGrowth} from '../src/growthActions.js';
import {assignTalent} from "../src/legacySystems.js";
import {equipGear} from "../src/equipment.js";
import {
 GENES,geneBonuses,speciesIdOf,breedEgg,hatchEgg,normalizeHatchery,normalizeOffspring,
 BREED_COST_BONES,BREED_COST_HERBS,BREED_COOLDOWN_MS,INCUBATION_MS,renameOffspring,lineageRecord,breedingPlan,sharedBreedingAncestors,heritableGenePool,heritableGeneOdds,heritableGeneDetails
} from "../src/breeding.js";

const now=1_700_000_000_000;
function parents(){
 const save=newSave(now);
 return {...save,bones:200000,essence:80,shards:90,idle:{...save.idle,herbs:100,stones:500},
   dinos:save.dinos.map(d=>d.id==="rex"||d.id==="raptor"?{...d,level:50,mutations:d.id==="rex"?["predator-instinct"]:[]}:d)};
}
test("starting roster can breed a compatible carnivore pair at 25% growth",()=>{
 const s=parents(),res=breedEgg(s,"rex","raptor",species,now,()=>0);
 assert.equal(res.ok,true);assert.equal(res.save.bones,s.bones-BREED_COST_BONES);
 assert.equal(res.save.idle.herbs,s.idle.herbs-BREED_COST_HERBS);
 assert.equal(res.save.hatchery.eggs.length,1);
 assert.equal(res.egg.genes.length,2);
 assert.ok(res.egg.readyAt>now);assert.ok(res.egg.readyAt<=now+INCUBATION_MS);
 assert.equal(s.hatchery.eggs.length,0,"input not mutated");
});
test("breeding cannot occur between different diets or juvenile parents",()=>{
 const s=parents();
 assert.match(breedEgg(s,"rex","tri",species,now).reason,/same diet/);
 assert.match(breedEgg(s,"rex","rex",species,now).reason,/two different/);
 const juvenile={...s,dinos:s.dinos.map(d=>d.id==="raptor"?{...d,level:24}:d)};
 assert.match(breedEgg(juvenile,"rex","raptor",species,now).reason,/25%/);
});
test("breeding blocks parent-child, sibling and first-cousin pairings from saved lineage",()=>{
 const s=parents(),rex=s.dinos.find(d=>d.id==="rex");
 const offspring=(id,parents=[])=>({...rex,id,name:id,speciesId:"rex",parents,level:50,generation:2});
 const parentChild={...s,dinos:[...s.dinos,offspring("bred-child",["rex"])]};
 assert.match(breedEgg(parentChild,"rex","bred-child",species,now).reason,/close ancestry/);
 const siblings={...s,dinos:[...s.dinos,offspring("bred-sibling-a",["rex","raptor"]),offspring("bred-sibling-b",["rex","raptor"])]};
 assert.match(breedEgg(siblings,"bred-sibling-a","bred-sibling-b",species,now).reason,/close ancestry/);
 const cousins={...s,dinos:[...s.dinos,offspring("bred-shared-grandparent"),offspring("bred-parent-a",["bred-shared-grandparent"]),offspring("bred-parent-b",["bred-shared-grandparent"]),offspring("bred-cousin-a",["bred-parent-a","bred-other-a"]),offspring("bred-cousin-b",["bred-parent-b","bred-other-b"])]};
 assert.match(breedEgg(cousins,"bred-cousin-a","bred-cousin-b",species,now).reason,/close ancestry/);
 assert.equal(breedEgg(s,"rex","raptor",species,now,()=>.2).ok,true,"unrelated compatible founders remain breedable");
});
test("family record lists every rostered partner blocked by shared parents or grandparents",()=>{
 const s=parents(),rex=s.dinos.find(d=>d.id==="rex"),offspring=(id,parents=[])=>({...rex,id,name:id,speciesId:"rex",parents,level:50,generation:2});
 const cousins={...s,dinos:[...s.dinos,offspring("bred-shared-grandparent"),offspring("bred-parent-a",["bred-shared-grandparent"]),offspring("bred-parent-b",["bred-shared-grandparent"]),offspring("bred-cousin-a",["bred-parent-a","bred-other-a"]),offspring("bred-cousin-b",["bred-parent-b","bred-other-b"])]};
 const family=lineageRecord(cousins,"bred-cousin-a");
 assert.ok(family.closeRelatives.some(d=>d.id==="bred-shared-grandparent"));
 assert.ok(family.closeRelatives.some(d=>d.id==="bred-parent-a"));
 assert.ok(family.closeRelatives.some(d=>d.id==="bred-parent-b"));
 assert.ok(family.closeRelatives.some(d=>d.id==="bred-cousin-b"));
 assert.equal(family.closeRelatives.some(d=>d.id==="rex"),false);
});
test("breeding preview names the shared ancestor without changing eligibility rules",()=>{
 const s=parents(),rex=s.dinos.find(d=>d.id==="rex"),offspring=(id,parents=[])=>({...rex,id,name:id,speciesId:"rex",parents,level:50,generation:2});
 const cousins={...s,dinos:[...s.dinos,offspring("bred-shared-grandparent",[]),offspring("bred-parent-a",["bred-shared-grandparent"]),offspring("bred-parent-b",["bred-shared-grandparent"]),offspring("bred-cousin-a",["bred-parent-a","bred-other-a"]),offspring("bred-cousin-b",["bred-parent-b","bred-other-b"]) ]};
 const plan=breedingPlan(cousins,"bred-cousin-a","bred-cousin-b",species,now);
 assert.equal(plan.ok,false);
 assert.deepEqual(plan.sharedAncestors.map(ancestor=>ancestor.name),["bred-shared-grandparent"]);
 assert.deepEqual(sharedBreedingAncestors(cousins.dinos,cousins.dinos.find(d=>d.id==="bred-cousin-a"),cousins.dinos.find(d=>d.id==="bred-cousin-b")).map(ancestor=>ancestor.id),["bred-shared-grandparent"]);
 assert.equal(breedEgg(s,"rex","raptor",species,now,()=>.2).ok,true);
});
test("parent gene cards use the same inherited or natural gene pool as the forecast",()=>{
 const s=parents(),rex=s.dinos.find(d=>d.id==="rex"),tri=s.dinos.find(d=>d.id==="tri");
 assert.deepEqual(heritableGenePool(rex,species),["apex"]);
 assert.deepEqual(heritableGenePool(tri,species),["shell"]);
 assert.deepEqual(heritableGenePool({...rex,genes:["shell","apex"]},species),["shell","apex"]);
 assert.deepEqual(heritableGenePool({...rex,genes:["apex","apex"]},species),["apex","apex"]);
});
test("parent gene odds preserve duplicate-entry selection weights",()=>{
 const rex=parents().dinos.find(d=>d.id==="rex");
 assert.deepEqual(heritableGeneOdds(rex,species),[{id:"apex",chance:1}]);
 assert.deepEqual(heritableGeneOdds({...rex,genes:["shell","apex"]},species),[{id:"shell",chance:.5},{id:"apex",chance:.5}]);
 assert.deepEqual(heritableGeneOdds({...rex,genes:["apex","apex"]},species),[{id:"apex",chance:1}]);
});
test("parent gene details pair each pass-on chance with its existing trait effect",()=>{
 const rex=parents().dinos.find(d=>d.id==="rex");
 assert.deepEqual(heritableGeneDetails(rex,species),[{id:"apex",chance:1,name:"Apex Instinct",description:"+8% attack"}]);
 assert.deepEqual(heritableGeneDetails({...rex,genes:["shell","apex"]},species).map(({id,chance,name,description})=>({id,chance,name,description})),[
  {id:"shell",chance:.5,name:"Ancient Hide",description:"+10% health"},
  {id:"apex",chance:.5,name:"Apex Instinct",description:"+8% attack"}
 ]);
});
test("breeding requires crafting resources; parent cooldown blocks repeat breeding",()=>{
 const s=parents();
 const broke={...s,bones:5};
 assert.equal(breedEgg(broke,"rex","raptor",species,now).ok,false);
 const noHerbs={...s,idle:{...s.idle,herbs:0}};
 assert.equal(breedEgg(noHerbs,"rex","raptor",species,now).ok,false);
 const first=breedEgg(s,"rex","raptor",species,now,()=>.2);
 assert.equal(breedEgg(first.save,"rex","raptor",species,now+1000).ok,false);
 assert.equal(first.save.hatchery.cooldowns.rex,now+BREED_COOLDOWN_MS);
});
test("hatch can only happen after incubation, then creates an individual hatchling",()=>{
 const first=breedEgg(parents(),"rex","raptor",species,now,()=>0);
 const early=hatchEgg(first.save,first.egg.id,species,now+1000);
 assert.equal(early.ok,false);
 const outcome=hatchEgg(first.save,first.egg.id,species,first.egg.readyAt);
 assert.equal(outcome.ok,true);
 assert.match(outcome.child.id,/^bred-/);
 assert.equal(outcome.child.level,1);assert.equal(outcome.child.generation,1);
 assert.equal(outcome.child.owned,true);assert.equal(outcome.child.prime,false);
 assert.equal(outcome.save.hatchery.eggs.length,0);
 assert.equal(outcome.save.hatchery.totalHatched,1);
 assert.equal(outcome.save.dinos.length,species.length+1);
 assert.equal(speciesForDino(outcome.child).id,outcome.child.speciesId);
 assert.equal(hatchEgg(outcome.save,first.egg.id,species,first.egg.readyAt).ok,false);
});
test("inherited genes affect real pack power, DNA stats and training",()=>{
 const first=breedEgg(parents(),"rex","raptor",species,now,()=>0);
 const hatch=hatchEgg(first.save,first.egg.id,species,first.egg.readyAt);
 const baby=hatch.child;
 assert.ok(Math.abs(geneBonuses(baby).attack-1.16)<1e-9);
 const raw={...baby,genes:[]};
 assert.ok(combatPower([baby],hatch.save.idle,hatch.save.inventory)>combatPower([raw],hatch.save.idle,hatch.save.inventory));
 const grown=trainGrowth(hatch.save,baby.id);
 assert.equal(grown.ok,true);
 assert.equal(grown.save.dinos.find(d=>d.id===baby.id).level,2);
});
test("hatched dinosaurs can be trained, equipped, mutated, and spend growth-earned talent points",()=>{
 const first=breedEgg(parents(),"rex","raptor",species,now,()=>0);
 const hatch=hatchEgg(first.save,first.egg.id,species,first.egg.readyAt);
 let s=hatch.save;
 s={...s,dinos:s.dinos.map(d=>d.id===hatch.child.id?{...d,level:50}:d)};
 const gear={...s.inventory.items[0],uid:"new-hatchling-gear"};
 s={...s,inventory:{...s.inventory,items:[...s.inventory.items,gear]}};
 const eq=equipGear(s,hatch.child.id,gear.uid);
 assert.equal(eq.ok,true);s=eq.save;
 const talent=assignTalent(s,hatch.child.id,"ferocity");
 assert.equal(talent.ok,true);s=talent.save;
 const mutation=acquireMutation(s,hatch.child.id,"iron-hide",species);
 assert.equal(mutation.ok,true);
});
test("hatched dinosaur and pending eggs survive save export/import migration",()=>{
 const s=parents();
 const first=breedEgg(s,"rex","raptor",species,now,()=>.21);
 const second=breedEgg(first.save,"rex","raptor",species,now+BREED_COOLDOWN_MS+1000,()=>.8);
 assert.equal(second.ok,true);
 const baby=hatchEgg(second.save,first.egg.id,species,first.egg.readyAt);
 assert.equal(baby.ok,true);
 const restored=restore(JSON.parse(JSON.stringify(baby.save)));
 const child=restored.dinos.find(d=>d.id===baby.child.id);
 assert.ok(child);assert.deepEqual(child.genes,baby.child.genes);
 assert.equal(restored.hatchery.eggs.length,1);
 assert.equal(restored.hatchery.totalHatched,1);
 assert.equal(restored.dinos.find(d=>d.id==="rex").level,50);
 assert.equal(restored.bones,baby.save.bones);
});
test("hatchery egg limit prevents spending bones on a third concurrent egg",()=>{
 let s=parents();
 // Distinct compatible parents with staggered timestamps after the 6h cooldown.
 for(let i=0;i<2;i++){
  const result=breedEgg(s,"rex","raptor",species,now+i*(BREED_COOLDOWN_MS+1000),()=>0);
  assert.equal(result.ok,true);
  s=result.save;
 }
 const third=breedEgg(s,"rex","raptor",species,now+2*(BREED_COOLDOWN_MS+1000),()=>0);
 assert.equal(third.ok,false);
 assert.match(third.reason,/full/);
});
test("nursery has a hard 20 child cap and filters unsafe or duplicate imported IDs",()=>{
 const first=breedEgg(parents(),"rex","raptor",species,now,()=>0);
 const hatch=hatchEgg(first.save,first.egg.id,species,first.egg.readyAt);
 const many=Array.from({length:25},(_,i)=>({...hatch.child,id:"bred-test-"+i}));
 const restored=restore({...hatch.save,dinos:[...hatch.save.dinos,...many]});
 assert.equal(restored.dinos.filter(d=>d.speciesId).length,20);
 assert.equal(restored.dinos.length,species.length+20);
 assert.equal(restored.hatchery.totalHatched,1);
});
test("breed gene normalization rejects unknown genes or invalid parents",()=>{
 const s=parents();
 const egg=breedEgg(s,"rex","raptor",species,now,()=>0).egg;
 egg.genes=["shell","unsafe-unknown"];
 const clean=normalizeHatchery({eggs:[egg],cooldowns:{"unknown-parent":1000},totalHatched:-7},new Set(["rex","raptor"]));
 assert.deepEqual(clean.eggs[0].genes,["shell"]);
 assert.equal(clean.cooldowns["unknown-parent"],undefined);
 assert.equal(clean.totalHatched,0);
});

test("hatchling renaming persists across imports without changing genetics",()=>{
 const egg=breedEgg(parents(),"rex","raptor",species,now,()=>0).egg;
 const bred=breedEgg(parents(),"rex","raptor",species,now,()=>0);
 const hatched=hatchEgg(bred.save,bred.egg.id,species,bred.egg.readyAt);
 const before=hatched.child;
 const renamed=renameOffspring(hatched.save,before.id,"Ashrunner");
 assert.equal(renamed.ok,true);
 const copy=restore(JSON.parse(JSON.stringify(renamed.save)));
 const child=copy.dinos.find(d=>d.id===before.id);
 assert.equal(child.name,"Ashrunner");
 assert.deepEqual(child.genes,before.genes);
 assert.equal(child.speciesId,before.speciesId);
 assert.equal(renameOffspring(copy,before.id,"<script>").ok,false);
 assert.equal(renameOffspring(copy,"rex","King").ok,false);
 assert.equal(renameOffspring(copy,before.id,"").ok,false);
});
