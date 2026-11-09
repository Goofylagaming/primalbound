import test from 'node:test';
import assert from 'node:assert/strict';
import {PROGRESSION_CHAPTERS,PROGRESSION_GOALS,legacyRecord} from '../src/progressionMilestones.js';
import {progressionStats} from '../src/progressionStats.js';
import {collectionRecords,collectionPage,habitatPlan,breedingTargetChance,rankBreedingPartners} from '../src/progressionPlanning.js';
const habitats=['Forest','Wetlands','Plains','Desert','Alpine'];
const ranks=[{wins:10,title:'Field Companion'},{wins:25,title:'Seasoned Tracker'},{wins:50,title:'Veteran Hunter'},{wins:100,title:'Expedition Icon'},{wins:250,title:'Species Legend'}];
const catalog=[{id:'rex',species:'Tyrannosaurus',name:'Ragnar',diet:'Carnivore',group:'Dinosaurs',rarity:'Legendary',unlock:1},{id:'tri',species:'Triceratops',name:'Thorne',diet:'Herbivore',group:'Dinosaurs',rarity:'Epic',unlock:7},{id:'hybrid-x',species:'Test Hybrid',name:'Hybrid',diet:'Carnivore',group:'Hybrids',rarity:'Legendary',unlock:10}];
const fresh=()=>({stage:1,dinos:[{id:'rex',owned:true,level:1},{id:'tri',owned:false,level:1},{id:'hybrid-x',owned:false,level:1}],hatchery:{totalHatched:0}});
const frozen=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(frozen);}return value;};
test('five chapters have three unique goals each with finite deterministic rewards',()=>{
 assert.equal(PROGRESSION_CHAPTERS.length,5);assert.equal(PROGRESSION_GOALS.length,15);assert.equal(new Set(PROGRESSION_GOALS.map(g=>g.id)).size,15);
 for(const c of PROGRESSION_CHAPTERS)assert.equal(PROGRESSION_GOALS.filter(g=>g.chapter===c.id).length,3);
 for(const g of PROGRESSION_GOALS){assert.ok(g.target>0);assert.ok(g.name&&g.description&&g.activity);for(const n of Object.values(g.reward))assert.ok(Number.isSafeInteger(n)&&n>=0);}
});
test('progression read on a fresh save gives zero new counters without mutation',()=>{
 const s=frozen(fresh()),before=JSON.stringify(s);assert.ok(Object.values(progressionStats(s,habitats)).every(n=>n===0));assert.equal(JSON.stringify(s),before);
});
for(const value of [-1,NaN,Infinity,'250',2.5,null])test('invalid mastery counters do not grant progress: '+String(value),()=>{
 const s=fresh();s.speciesMastery={rex:value};assert.equal(progressionStats(s,habitats).masteryField,0);
});
test('mastery counts species, not duplicate companions or foreign IDs',()=>{
 const s=fresh();s.dinos.push({id:'bred-one',speciesId:'rex',owned:true,level:100});s.speciesMastery={rex:250,tri:50,'hybrid-x':250,foreign:250};
 const v=progressionStats(s,habitats);assert.equal(v.masteryField,2);assert.equal(v.masteryVeterans,2);assert.equal(v.masteryLegends,1);
});
test('decorations are deduplicated and unknown habitats do not count',()=>{
 const s=fresh();s.habitatDecorations=['Forest','Forest','invented','Alpine'];assert.equal(progressionStats(s,habitats).decoratedHabitats,2);
});
test('lineage counts only owned bred individuals and recorded hatches, not incubating eggs',()=>{
 const s=fresh();s.dinos.push({id:'bred-child',speciesId:'rex',owned:true,generation:3},{id:'bred-other',speciesId:'rex',owned:false,generation:19},{id:'rex-fake',owned:true,generation:20});s.hatchery={totalHatched:5,eggs:[{generation:8}]};
 const v=progressionStats(s,habitats);assert.equal(v.lineageGeneration,3);assert.equal(v.totalHatched,5);
});
test('Rift uses recorded best depth rather than an unbanked route snapshot',()=>{
 const s=fresh();s.ancientRift={bestDepth:9,active:{depth:25}};assert.equal(progressionStats(s,habitats).riftBest,9);
});
test('legacy titles use unique earned/claimed new goals, not balances or unknown IDs',()=>{
 const ids=PROGRESSION_GOALS.slice(0,3).map(g=>g.id),v=legacyRecord({earned:[...ids,...ids,'unknown'],claimed:[ids[0]]});assert.equal(v.earned,3);assert.equal(v.rank.title,'Pathfinder');assert.equal(v.next.goals,6);
 assert.equal(legacyRecord({claimed:PROGRESSION_GOALS.map(g=>g.id)}).next,null);assert.equal(legacyRecord(null).earned,0);
});
test('collection uses catalog order, unique individuals and distinct species',()=>{
 const s=fresh();s.dinos.push({...s.dinos[0]},{id:'bred-child',speciesId:'rex',owned:true,level:100},{id:'foreign',owned:true});
 const rows=collectionRecords(frozen(s),catalog,ranks);assert.equal(rows.length,3);assert.equal(rows[0].individuals,2);assert.equal(rows[0].adults,1);assert.equal(rows.filter(r=>r.owned).length,1);
});
test('unowned, retired and hybrid collection states are presented explicitly',()=>{
 const s=fresh();s.stage=100;s.dinos[0].retired=true;s.dinos[2].owned=true;s.speciesMastery={'hybrid-x':250};
 const rows=collectionRecords(s,catalog,ranks);assert.equal(rows[0].retired,1);assert.equal(rows[1].recruitable,true);assert.equal(rows[2].recruitable,false);assert.equal(rows[2].next,null);assert.equal(rows[2].wins,0);
});
for(const [wins,rank,next] of [[0,null,10],[9,null,10],[10,10,25],[25,25,50],[50,50,100],[100,100,250],[250,250,null],[999,250,null]])test('mastery boundary '+wins,()=>{
 const s=fresh();s.speciesMastery={rex:wins};const r=collectionRecords(s,catalog,ranks)[0];assert.equal(r.rank?.wins??null,rank);assert.equal(r.next?.wins??null,next);
});
test('collection filters and page clamping are deterministic',()=>{
 const records=collectionRecords(fresh(),catalog,ranks);
 assert.equal(collectionPage(records,{status:'missing'}).total,2);assert.equal(collectionPage(records,{search:'TYRANNO'}).total,1);assert.equal(collectionPage(records,{group:'Hybrids'}).total,1);
 assert.equal(collectionPage(records,{page:999,pageSize:1}).page,3);assert.equal(collectionPage(records,{page:-5,pageSize:1}).page,1);
 assert.deepEqual(collectionPage(records,{search:'no match'}).rows,[]);assert.equal(collectionPage(records,{search:'no match'}).pages,1);
});
test('habitat planning differentiates saved assignments from available reserves',()=>{
 const s={dinos:['a','b','c','d'].map(id=>({id,owned:true})),sanctuaryHabitats:{a:'Forest',b:'Forest'},habitatDecorations:['Alpine']};
 const before=JSON.stringify(s),v=habitatPlan(frozen(s),[s.dinos[0],s.dinos[2],s.dinos[3]],habitats,{},3);
 assert.equal(v.unassigned,2);assert.equal(v.rows[0].assigned,2);assert.equal(v.rows[0].residents,1);assert.equal(v.rows[0].unavailable,1);assert.equal(v.rows[0].needed,2);assert.equal(v.rows[0].canComplete,true);assert.equal(v.rows[4].needed,0);assert.equal(JSON.stringify(s),before);
});
test('duplicate reserve entries cannot inflate available habitat residents',()=>{
 const s={dinos:[{id:'a',owned:true}],sanctuaryHabitats:{}};assert.equal(habitatPlan(s,[s.dinos[0],s.dinos[0]],habitats,{},3).unassigned,1);
});
const forecast={hasForecast:true,ok:true,duration:100,speciesOutcomes:[{id:'rex',chance:.5},{id:'other',chance:.5}],geneOutcomes:[{genes:['apex','apex'],chance:.25},{genes:['apex','shell'],chance:.5},{genes:['shell','shell'],chance:.25}]};
test('breeding target chance uses at-least-one gene outcome with species roll',()=>assert.equal(breedingTargetChance(forecast,{speciesId:'rex',geneId:'apex'}),.375));
test('two-copy gene target uses the exact double-gene outcome',()=>assert.equal(breedingTargetChance(forecast,{speciesId:'rex',geneId:'apex',copies:2}),.125));
test('species-only target sums all gene outcomes exactly once',()=>assert.equal(breedingTargetChance(forecast,{speciesId:'rex',geneId:''}),.5));
for(const target of [{speciesId:'unknown',geneId:'apex'},{speciesId:'rex',geneId:'unknown'},{speciesId:'rex',geneId:'apex',copies:3}])test('impossible or invalid target produces zero: '+JSON.stringify(target),()=>assert.equal(breedingTargetChance(forecast,target),0));
test('unavailable parents can retain a forecast but are ranked after ready partners',()=>{
 const rows=[{id:'a',plan:{...forecast,ok:false,speciesOutcomes:[{id:'rex',chance:1}]}},{id:'b',plan:forecast},{id:'c',plan:{hasForecast:false}}],before=JSON.stringify(rows);
 const result=rankBreedingPartners(frozen(rows),{speciesId:'rex',geneId:''});assert.deepEqual(result.map(r=>r.id),['b','a']);assert.equal(result[1].chance,1);assert.equal(JSON.stringify(rows),before);
});
test('partner ties have stable identifiers and bounded output',()=>{
 const rows=['c','a','b'].map(id=>({id,plan:forecast}));assert.deepEqual(rankBreedingPartners(rows,{speciesId:'rex'},2).map(r=>r.id),['a','b']);
});
