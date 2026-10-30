import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,species,biomes,encounters} from '../src/game.js';
import {expeditionJournal,journalPage,resolveJournalDestination,JOURNAL_SECTIONS,JOURNAL_PAGE_SIZE} from '../src/expeditionJournal.js';
import {quoteMission,dispatchMission,collectMissions} from '../src/sanctuaryMissions.js';
import {startCrafting,collectCrafting} from '../src/crafting.js';
import {xpForLevel} from '../src/campSkills.js';
import {breedEgg,hatchEgg} from '../src/breeding.js';
import {ANCIENT_HUNTS} from '../src/ancientHuntCatalog.js';
import {journeyView} from '../src/journey.js';
import {operationReview,dispatchOperation,startOperationNode,resolveOperationNode,extractOperation} from '../src/expeditionOperations.js';
import {reviewDungeonRun,beginDungeonRun,startDungeonFloor,createDungeonBattle,resolveDungeonFloor,collectDungeonRun} from '../src/dungeonRuns.js';
import {DUNGEONS} from '../src/dungeonCatalog.js';
const now=1793000000000;
function rich(){const s=newSave(now);s.stage=1001;s.bones=100000;s.idle.herbs=10000;s.idle.stones=10000;s.campSkills.skills.crafting.xp=xpForLevel(50);s.dinos=s.dinos.map(d=>({...d,level:100,owned:d.owned||d.id==='spino'}));return s;}
const freeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){Object.freeze(value);for(const x of Object.values(value))freeze(x);}return value;};

test('all nine record sections index a fresh save without inventing trophies, parentage or jobs',()=>{
 const s=newSave(now),index=expeditionJournal(s,now);
 assert.deepEqual(index.sections.map(s=>s.id),JOURNAL_SECTIONS.map(s=>s.id));assert.equal(index.sections.length,9);
 assert.equal(index.sections.find(s=>s.id==='creatures').total,species.length);assert.equal(index.sections.find(s=>s.id==='regions').total,20);
 assert.equal(index.sections.find(s=>s.id==='creatures').recorded,3);assert.equal(index.sections.find(s=>s.id==='trophies').recorded,0);
 assert.equal(index.sections.find(s=>s.id==='lineages').total,0);assert.equal(index.sections.find(s=>s.id==='expeditions').total,0);assert.equal(index.ready.length,0);
 assert.equal(index.cleared,0);assert.equal(index.currentTier,1);
});
test('indexing, filtering and destination resolution are pure on frozen existing saves',()=>{
 const s=rich();s.journey.pinned='first-steps';const before=JSON.stringify(s);freeze(s);
 const index=expeditionJournal(s,now);for(const section of JOURNAL_SECTIONS){journalPage(index,{section:section.id,search:'a',status:'all',page:99});}
 for(const row of index.records)assert.ok(resolveJournalDestination(s,{section:row.section,id:row.id},now));
 assert.equal(JSON.stringify(s),before);assert.deepEqual(index.milestones,journeyView(s));
});
test('campaign records use the frontier, keep all tiers inspectable and never advance progress',()=>{
 for(const stage of [1,1000,1001,6501,10000,10001]){
  const s={...newSave(now),stage},index=expeditionJournal(s,now),tier=Math.min(10,Math.floor((stage-1)/1000)+1);
  assert.equal(index.currentTier,tier);assert.equal(index.cleared,stage-1);
  for(const region of biomes){const row=index.records.find(r=>r.section==='regions'&&r.id===region.id),destination=resolveJournalDestination(s,row,now);assert.ok(destination.stage>=1&&destination.stage<=10000);assert.equal(s.stage,stage);}
  const last=index.records.find(r=>r.id==='campaign-10000');assert.equal(last.status,stage===10001?'recorded':stage===10000?'available':'locked');
 }
});
test('Guardian search, tier and status compose, with bounded pages for the full campaign',()=>{
 const index=expeditionJournal({...rich(),stage:6501},now),all=journalPage(index,{section:'guardians'});
 assert.equal(all.rows.length,JOURNAL_PAGE_SIZE);assert.ok(all.total>1000);
 const first=journalPage(index,{section:'guardians',tier:'7',status:'locked',search:'stage 66'});assert.ok(first.total>0);assert.ok(first.rows.every(r=>r.tier===7&&r.status==='locked'&&r.summary.includes('Stage 66')));
 const final=journalPage(index,{section:'guardians',page:Number.MAX_SAFE_INTEGER});assert.equal(final.page,final.pages);assert.ok(final.rows.length<=24);
 assert.equal(journalPage(index,{section:'guardians',search:'no-such-record',page:400}).page,1);
 assert.equal(journalPage(index,{section:'guardians',page:-3}).page,1);
});
test('Prime records reflect real eligibility and trophies require actual clear ledgers',()=>{
 const s=rich();s.stage=10001;let index=expeditionJournal(s,now);
 assert.equal(index.records.find(r=>r.section==='guardians'&&r.id==='prime-trial-1').status,'available');
 assert.equal(index.records.find(r=>r.id==='trial:prime-trial-1').status,'locked');
 s.primeTrials.clears['prime-trial-1']=1;index=expeditionJournal(s,now);
 assert.equal(index.records.find(r=>r.id==='trial:prime-trial-1').status,'recorded');assert.equal(index.records.find(r=>r.section==='guardians'&&r.id==='prime-trial-2').status,'available');
 s.operations.history=[{id:'old-route',typeId:'ancient-trail',cleared:5,total:5}];assert.equal(expeditionJournal(s,now).records.filter(r=>r.section==='trophies'&&r.id.startsWith('ancient:')&&r.status==='recorded').length,0);
});
test('fossils count recorded positive integer pieces, retain unknown specimens and target the selected archive entry',()=>{
 const s=rich();s.researchArchive={fossilCount:999999,fossils:{rex:{skull:2,limb:-1,vertebra:'4','rare-specimen':1},'retained-unknown':{limb:1}}};
 const rows=expeditionJournal(s,now).records.filter(r=>r.section==='fossils');assert.equal(rows.length,2);assert.match(rows[0].summary,/2\/4 unique fragments · 1 duplicates/);
 assert.deepEqual(resolveJournalDestination(s,{section:'fossils',id:'retained-unknown'},now),{tab:'operations',view:'archive',speciesId:'retained-unknown'});
});
test('mission readiness uses existing jobs, routes without collecting and rejects a stale collected job',()=>{
 const s=rich(),q=quoteMission(s,'fernwood-foraging',['spino'],species,now);assert.equal(q.ok,true,q.reason);
 const sent=dispatchMission(s,'fernwood-foraging',['spino'],q.token,species,now);assert.equal(sent.ok,true);const at=sent.job.readyAt;
 assert.equal(expeditionJournal(sent.save,at-1).ready.length,0);assert.equal(expeditionJournal(sent.save,at).ready.length,1);assert.equal(expeditionJournal(sent.save,now-10000).ready.length,0);
 const target={section:'expeditions',id:'mission:'+sent.job.id};assert.equal(resolveJournalDestination(sent.save,target,at).tab,'roster');assert.equal(sent.save.missions.active.length,1);
 const collected=collectMissions(sent.save,[sent.job.id],at);assert.equal(collected.ok,true,collected.reason);assert.equal(resolveJournalDestination(collected.save,target,at),null);
});
test('crafting readiness and recipe routes preserve paid work orders across reload',()=>{
 const s=rich(),started=startCrafting(s,'field-tonic',5,now);assert.equal(started.ok,true,started.reason);
 const loaded=restore(JSON.parse(JSON.stringify(started.save)),now),target={section:'expeditions',id:'order:'+started.job.id};
 assert.equal(expeditionJournal(loaded,started.job.readyAt-1).ready.length,0);assert.equal(expeditionJournal(loaded,started.job.readyAt).ready.length,1);
 assert.deepEqual(resolveJournalDestination(loaded,target,started.job.readyAt),{tab:'camp',view:'crafting:field-tonic'});
 const claimed=collectCrafting(loaded,started.job.id,started.job.readyAt);assert.equal(claimed.ok,true);assert.equal(resolveJournalDestination(claimed.save,target,started.job.readyAt),null);
});
test('egg readiness is read-only and hatched family records keep individual identities and names',()=>{
 const s=rich(),bred=breedEgg(s,'rex','raptor',species,now,()=>.2);assert.equal(bred.ok,true,bred.reason);const egg=bred.save.hatchery.eggs[0],before=JSON.stringify(bred.save);
 assert.equal(expeditionJournal(bred.save,egg.readyAt-1).ready.length,0);assert.equal(expeditionJournal(bred.save,egg.readyAt).ready.length,1);assert.equal(JSON.stringify(bred.save),before);
 const hatched=hatchEgg(bred.save,egg.id,species,egg.readyAt);assert.equal(hatched.ok,true,hatched.reason);const child=hatched.save.dinos.find(d=>d.speciesId);child.name='Aster';
 const index=expeditionJournal(hatched.save,egg.readyAt),record=index.records.find(r=>r.section==='lineages'&&r.id===child.id);assert.equal(record.title,'Aster');assert.equal(record.details.length,2);
 assert.deepEqual(resolveJournalDestination(hatched.save,record,egg.readyAt),{tab:'hatchery',lineageId:child.id});assert.equal(resolveJournalDestination(hatched.save,{section:'expeditions',id:'egg:'+egg.id},egg.readyAt),null);
});
test('Ancient trophy records require collected clears and route to the exact Hunt',()=>{
 const s=rich(),id=ANCIENT_HUNTS[2].id;s.ancientHunts.records[id].clears=1;
 const target={section:'trophies',id:'ancient:'+id};assert.equal(expeditionJournal(s,now).records.find(r=>r.section===target.section&&r.id===target.id).status,'recorded');
 assert.deepEqual(resolveJournalDestination(s,target,now),{tab:'operations',view:'ancients',huntId:id});
 assert.equal(expeditionJournal({...s,ancientHunts:undefined},now).records.filter(r=>r.section==='trophies'&&r.id.startsWith('ancient:')&&r.status==='recorded').length,0);
});
test('caller-supplied destinations, stages and unknown IDs cannot change a resolved route',()=>{
 const s=rich();assert.equal(resolveJournalDestination(s,{section:'bad',id:'rex'},now),null);assert.equal(resolveJournalDestination(s,null,now),null);
 const target={section:'creatures',id:'rex',tab:'legacy',stage:10000,url:'javascript:bad()'};assert.deepEqual(resolveJournalDestination(s,target,now),{tab:'codex',search:'Tyrannosaurus'});assert.equal(s.stage,1001);
 const research=resolveJournalDestination(s,{section:'research',id:'ancient-studies'},now);assert.deepEqual(research,{tab:'operations',view:'research',branchId:'ancient-studies'});
});

test('creature records search both species and individual names without merging their identities',()=>{
 const s=newSave(now);s.dinos.find(d=>d.id==='rex').name='My Raptor-Eater';const index=expeditionJournal(s,now);
 for(const search of ['Tyrannosaurus','Ragnar','My Raptor-Eater'])assert.equal(journalPage(index,{section:'creatures',search}).rows.find(r=>r.id==='rex')?.title,'Tyrannosaurus');
 assert.deepEqual(resolveJournalDestination(s,{section:'creatures',id:'rex'},now),{tab:'codex',search:'Tyrannosaurus'});
});

test('completed field operations and dungeon runs stay pending until their original extraction action',()=>{
 let s=rich();const plan=operationReview(s,{typeId:'survey',biomeId:biomes[0].id,modifierId:'none',supply:'none',crew:s.active.slice(0,2)},{biomes,encounters});assert.equal(plan.ok,true,plan.reason);s=dispatchOperation(s,plan,now).save;
 const opId=s.operations.active.id;while(s.operations.active.status!=='ready'){s=startOperationNode(s,opId).save;s=resolveOperationNode(s,opId,true).save;}
 const before=JSON.stringify(s),row=expeditionJournal(s,now).ready.find(r=>r.id==='operation:'+opId);assert.equal(row.status,'ready');assert.deepEqual(resolveJournalDestination(s,row,now),{tab:'operations',view:'operations'});assert.equal(JSON.stringify(s),before);
 const extracted=extractOperation(s,opId);assert.equal(extracted.ok,true,extracted.reason);assert.equal(resolveJournalDestination(extracted.save,row,now),null);
 s=rich();const review=reviewDungeonRun(s,DUNGEONS[0].id,now,()=>.5);assert.equal(review.ok,true,review.reason);s=beginDungeonRun(s,review,now).save;const runId=s.dungeons.active.id;
 for(let floor=0;floor<5;floor++){const run=s.dungeons.active,started=startDungeonFloor(s,runId);assert.equal(started.ok,true,started.reason);const battle=createDungeonBattle(run);const result=resolveDungeonFloor(started.save,runId,floor,{...battle,ended:true,victory:true,enemyHP:0});assert.equal(result.ok,true,result.reason);s=result.save;}
 const held=JSON.stringify(s),cargo=expeditionJournal(s,now).ready.find(r=>r.id==='dungeon:'+runId);assert.equal(cargo.title,DUNGEONS[0].name);assert.equal(cargo.status,'ready');assert.deepEqual(resolveJournalDestination(s,cargo,now),{tab:'dungeons'});assert.equal(JSON.stringify(s),held);
 const claimed=collectDungeonRun(s,runId,now);assert.equal(claimed.ok,true,claimed.reason);assert.equal(resolveJournalDestination(claimed.save,cargo,now),null);
});

test('individual profile destinations are rechecked against the currently owned species members',()=>{
 const s=newSave(now),target={section:'creatures',id:'rex',individualId:'rex'};assert.deepEqual(resolveJournalDestination(s,target,now),{tab:'roster',profileId:'rex'});
 assert.equal(resolveJournalDestination(s,{...target,individualId:'tri'},now),null);assert.equal(resolveJournalDestination(s,{...target,individualId:'ghost'},now),null);
 s.dinos.find(d=>d.id==='rex').owned=false;assert.equal(resolveJournalDestination(s,target,now),null);assert.equal(s.stage,1);
});

test('completed field records open the dedicated field log without changing the save',()=>{
 const s=rich();s.operations.history=[{id:'field-log-proof',typeId:'survey',biomeId:biomes[0].id,cleared:3,total:3,bones:75,finishedAt:now}];
 const before=JSON.stringify(s),record=expeditionJournal(s,now).records.find(r=>r.section==='expeditions'&&r.id==='history:field-log-proof:0');
 assert.ok(record);assert.deepEqual(resolveJournalDestination(s,record,now),{tab:'operations',view:'history'});assert.equal(JSON.stringify(s),before);
});
