import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,species} from '../src/game.js';
import {trophyCatalog,TROPHY_CATEGORIES} from '../src/trophyCatalog.js';
import {trophyHallView,saveTrophyDisplay,trophyDisplayAction,TROPHY_PAGE_SIZE} from '../src/trophyHall.js';
import {normalizeTrophyHall,trophyDisplayToken,TROPHY_DISPLAY_LIMIT} from '../src/trophyHallState.js';
import {recordCompanionDeed} from '../src/companionChronicle.js';
import {reviewDungeonRun,beginDungeonRun,startDungeonFloor,createDungeonBattle,resolveDungeonFloor,collectDungeonRun} from '../src/dungeonRuns.js';
import {DUNGEONS} from '../src/dungeonCatalog.js';
import {reviewAncientHunt,beginAncientHunt,startAncientBattle,resolveAncientBattle,collectAncientHunt} from '../src/ancientHunts.js';
import {expeditionJournal,resolveJournalDestination} from '../src/expeditionJournal.js';
import {createDeviceBackup,inspectSaveImport} from '../src/saveTransfer.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=1793070000000;
const find=(save,id)=>trophyCatalog(save).find(row=>row.id===id);
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
function rich(){let save=newSave(now);save.stage=10001;save.bones=100000;save.dinos=save.dinos.map(d=>({...d,level:100,prime:true}));return save;}
function decorated(){let save=rich();save.dungeons.clears[DUNGEONS[0].id]=2;save.titans.clears['verdant-expanse']=1;save.ancientHunts.records['moss-crowned-colossus'].clears=1;save.primeTrials.clears['prime-trial-1']=1;save.primeFrontier=1;save.challengeExpeditions.records['lone-tracker']={cleared:true};return recordCompanionDeed(save,{kind:'campaign',sourceId:'trophy-test',target:'Compys',crew:['rex','tri'],at:now});}
test('catalog contains 91 unique exhibits in eight categories, including all thirty dungeons, with no fresh ownership',()=>{
 const save=newSave(now),view=trophyHallView(save);assert.equal(view.total,91);assert.equal(view.earned,0);assert.deepEqual(view.display,[]);assert.equal(new Set(view.catalog.map(row=>row.id)).size,91);assert.deepEqual(view.categories.map(c=>c.id),TROPHY_CATEGORIES.map(c=>c.id));assert.equal(view.categories.find(c=>c.id==='dungeons').total,30);assert.ok(view.catalog.every(row=>!Object.hasOwn(row,'earnedAt')));
});
test('campaign banners require clearing the tier’s last stage, without claiming or advancing campaign rewards',()=>{
 for(let tier=1;tier<=10;tier++){const save=newSave(now);save.stage=tier*1000;assert.equal(find(save,'campaign:tier-'+tier).earned,false);save.stage++;const before=JSON.stringify(save);assert.equal(find(save,'campaign:tier-'+tier).earned,true);assert.equal(JSON.stringify(save),before);}
});
test('only strict clear ledgers award exhibits; attempts, held cargo, raw trophy IDs and malformed counters do not',()=>{
 for(const invalid of [true,'1',-1,1.5,NaN,Infinity]){const save=newSave(now);save.dungeons.clears[DUNGEONS[0].id]=invalid;save.titans.clears['verdant-expanse']=invalid;save.ancientHunts.records['moss-crowned-colossus'].clears=invalid;save.primeTrials.clears['prime-trial-1']=invalid;save.primeFrontier=invalid;assert.equal(trophyHallView(save).earned,0);}
 const save=newSave(now);save.trophyHall={display:['ancient:moss-crowned-colossus','campaign:tier-10']};save.dungeons.active={status:'ready',cleared:5};save.ancientHunts.active={status:'ready',targetId:'moss-crowned-colossus'};save.titans.attempts=100;save.operations.history=[{typeId:'ancient-trail',cleared:5,total:5}];assert.equal(trophyHallView(save).earned,0);assert.deepEqual(trophyHallView(save).display,[]);
});
test('a real five-floor dungeon earns its seal only after the original collection gate succeeds',()=>{
 let save=rich(),review=reviewDungeonRun(save,DUNGEONS[0].id,now);assert.equal(review.ok,true,review.reason);save=beginDungeonRun(save,review,now).save;const id=save.dungeons.active.id;
 for(let i=0;i<5;i++){const run=save.dungeons.active,started=startDungeonFloor(save,id),battle={...createDungeonBattle(run),ended:true,victory:true,enemyHP:0};save=resolveDungeonFloor(started.save,id,i,battle).save;}
 assert.equal(find(save,'dungeon:'+DUNGEONS[0].id).earned,false);
 const held={...save,bones:Number.MAX_SAFE_INTEGER};assert.equal(collectDungeonRun(held,id,now).ok,false);assert.equal(find(held,'dungeon:'+DUNGEONS[0].id).earned,false);
 const collected=collectDungeonRun(save,id,now);assert.equal(collected.ok,true,collected.reason);assert.equal(find(collected.save,'dungeon:'+DUNGEONS[0].id).count,1);assert.equal(collectDungeonRun(collected.save,id,now).ok,false);
});
test('a real Ancient victory earns its crest only after successful collection, including wallet failure and retry',()=>{
 let save=rich(),target='moss-crowned-colossus';save.ancientHunts.records[target]={surveyed:true,trails:1,analyzed:true,attempts:0,clears:0};save.researchArchive={insight:100,projects:{'ancient-studies':3},fossils:Object.fromEntries(species.slice(0,15).map(d=>[d.id,{skull:1,vertebra:1,limb:1,'rare-specimen':1}]))};
 const review=reviewAncientHunt(save,target,now);assert.equal(review.ok,true,review.reason);save=beginAncientHunt(save,review,now).save;const id=save.ancientHunts.active.id,started=startAncientBattle(save,id);save=resolveAncientBattle(started.save,id,{...started.battle,ended:true,victory:true,enemyHP:0}).save;
 assert.equal(find(save,'ancient:'+target).earned,false);const held={...save,bones:Number.MAX_SAFE_INTEGER};assert.equal(collectAncientHunt(held,id,now).ok,false);assert.equal(find(held,'ancient:'+target).earned,false);
 const collected=collectAncientHunt(save,id,now);assert.equal(collected.ok,true,collected.reason);assert.equal(find(collected.save,'ancient:'+target).count,1);
});
test('a collected partial dungeon return never earns the full-clear exhibit',()=>{
 const save=rich(),review=reviewDungeonRun(save,DUNGEONS[0].id,now),begun=beginDungeonRun(save,review,now).save,run=begun.dungeons.active,started=startDungeonFloor(begun,run.id),resolved=resolveDungeonFloor(started.save,run.id,0,{...createDungeonBattle(run),ended:true,victory:true,enemyHP:0}).save;
 const collected=collectDungeonRun(resolved,run.id,now);assert.equal(collected.ok,true,collected.reason);assert.equal(find(collected.save,'dungeon:'+DUNGEONS[0].id).earned,false);assert.equal(collected.save.dungeons.clears[DUNGEONS[0].id],0);
});
test('companion honours use exact owned individual deeds and never infer them from global wins or campaign completion',()=>{
 const old=rich();old.wins=100000;assert.equal(trophyHallView(old).categories.find(c=>c.id==='companions').earned,0);
 const save=decorated(),row=find(save,'accolade:trail-companion');assert.equal(row.count,2);assert.deepEqual(row.destination,{tab:'roster',profileId:'rex'});assert.equal(find(save,'accolade:trailblazer').earned,false);save.dinos.find(d=>d.id==='rex').owned=false;assert.deepEqual(find(save,row.id).destination,{tab:'roster',profileId:'tri'});
});
test('showcase saves six exact earned exhibits in order and changes only bounded cosmetic metadata',()=>{
 const save=freeze(decorated()),ids=trophyCatalog(save).filter(row=>row.earned).slice(0,TROPHY_DISPLAY_LIMIT).map(row=>row.id),result=saveTrophyDisplay(save,ids,trophyDisplayToken(save.trophyHall));assert.equal(result.ok,true);assert.deepEqual(result.save,{...save,trophyHall:{display:ids}});assert.deepEqual(trophyHallView(result.save).display.map(row=>row.id),ids);
 const reversed=saveTrophyDisplay(result.save,[...ids].reverse(),result.token);assert.equal(reversed.ok,true);assert.deepEqual(trophyHallView(reversed.save).display.map(row=>row.id),[...ids].reverse());const cleared=saveTrophyDisplay(reversed.save,[],reversed.token);assert.equal(cleared.ok,true);assert.deepEqual(cleared.save,{...save,trophyHall:{display:[]}});
});
test('forged, unearned, duplicate, over-cap and stale selections fail atomically',()=>{
 const save=decorated(),token=trophyDisplayToken(save.trophyHall),id='campaign:tier-1';
 for(const ids of [null,[id,id],Array.from({length:7},(_,i)=>'campaign:tier-'+(i+1)),['unknown:trophy'],['accolade:trailblazer'],[{}],[id,'unknown:trophy']])assert.equal(saveTrophyDisplay(save,ids,token).ok,false);
 assert.equal(saveTrophyDisplay(save,[id],undefined).ok,false);const first=saveTrophyDisplay(save,[id],token).save;assert.equal(saveTrophyDisplay(first,['campaign:tier-2'],token).ok,false);
});
test('action bridge rechecks the current showcase inside the state update and preserves a newer arrangement',()=>{
 const save=decorated(),token=trophyDisplayToken(save.trophyHall),newer=saveTrophyDisplay(save,['campaign:tier-2'],token).save;let updated;
 trophyDisplayAction({ids:['campaign:tier-1'],expected:token,readSave:()=>save,setSave:fn=>{updated=fn(newer);}});assert.equal(updated,newer);
 let calls=0;assert.equal(trophyDisplayAction({ids:['campaign:tier-1'],expected:token,readSave:()=>newer,setSave:()=>calls++}).ok,false);assert.equal(calls,0);
});
test('reading, filtering, paging and canonical destination resolution leave frozen saves unchanged',()=>{
 const save=freeze(decorated()),before=JSON.stringify(save),view=trophyHallView(save);assert.equal(view.rows.length,TROPHY_PAGE_SIZE);assert.equal(view.pages,8);
 const dungeons=trophyHallView(save,{category:'dungeons',page:99});assert.equal(dungeons.page,3);assert.equal(dungeons.rows.length,6);assert.ok(trophyHallView(save,{status:'earned'}).rows.every(row=>row.earned));assert.equal(trophyHallView(save,{search:'wildlands'}).matching,1);
 for(const row of view.catalog){const result=resolveJournalDestination(save,{section:'trophies',id:row.id,destination:{tab:'admin'},stage:999999},now);assert.deepEqual(result,row.destination);}
 assert.equal(resolveJournalDestination(save,{section:'trophies',id:'unknown:trophy'},now),null);assert.equal(expeditionJournal(save,now).sections.find(s=>s.id==='trophies').total,91);assert.equal(JSON.stringify(save),before);
});
test('normalization is bounded, rejects malformed IDs and never turns imported display requests into earned trophies',()=>{
 const raw={display:[null,{},'bad<script>','campaign:tier-1','campaign:tier-1',...Array.from({length:30},(_,i)=>'unknown:item-'+i)]},normal=normalizeTrophyHall(raw);assert.equal(normal.display.length,6);assert.equal(new Set(normal.display).size,6);assert.ok(Buffer.byteLength(JSON.stringify(normal))<700);
 const save=restore({...newSave(now),trophyHall:raw},now);assert.deepEqual(save.trophyHall,normal);assert.equal(trophyHallView(save).earned,0);assert.deepEqual(trophyHallView(save).display,[]);assert.equal(validateCloudSave(save),null);
});
test('older saves keep no invented showcase and current displays survive restore and device backup/import',()=>{
 const old={...rich(),version:16};delete old.trophyHall;const oldText=JSON.stringify(old),loaded=restore(old,now);assert.deepEqual(loaded.trophyHall,{display:[]});assert.equal(JSON.stringify(old),oldText);
 const save=decorated(),ids=['campaign:tier-1','dungeon:'+DUNGEONS[0].id,'accolade:trail-companion'],selected=saveTrophyDisplay(save,ids,trophyDisplayToken(save.trophyHall)).save;
 const restored=restore(selected,now);assert.deepEqual(trophyHallView(restored).display.map(row=>row.id),ids);const backup=createDeviceBackup(restored),imported=inspectSaveImport(JSON.parse(backup.contents),backup.contents,now).restored;assert.deepEqual(imported.trophyHall,restored.trophyHall);assert.deepEqual(trophyHallView(imported).display.map(row=>row.id),ids);assert.equal(validateCloudSave(imported),null);
});
