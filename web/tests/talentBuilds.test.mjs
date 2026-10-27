import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {reviewTalentBuild,applyTalentBuild,saveCurrentTalentBuild,removeTalentBuild,talentBuildToken,talentBuildAction} from '../src/talentBuilds.js';
import {normalizeTalentBuilds} from '../src/talentState.js';
import {recordCompanionDeed} from '../src/companionChronicle.js';
import {equipmentStats} from '../src/equipmentCatalog.js';
import {companionCardStats} from '../src/sanctuaryView.js';
import {createDeviceBackup,inspectSaveImport} from '../src/saveTransfer.js';
import {assignTalent} from '../src/legacySystems.js';
import {combatPower} from '../src/endgame.js';
const now=1793070000000;
const trained=(level=100)=>{const save=newSave(now);save.dinos=save.dinos.map(d=>d.id==='rex'?{...d,level,talents:{ferocity:0,fortitude:0,instinct:0}}:d);return save;};
const custom=ranks=>({kind:'custom',ranks});
const choose=(save,ranks)=>reviewTalentBuild(save,'rex',custom(ranks));
test('templates distribute exactly the existing natural Growth point budget at every milestone',()=>{
 for(let points=0;points<=10;points++)for(const id of ['striker','bulwark','balanced']){
  const save=trained(Math.max(1,points*10));save.dinos[0].primeGrowth=100;
  const result=reviewTalentBuild(save,'rex',{kind:'template',id});assert.equal(result.ok,true,result.reason);assert.equal(result.review.spent,points);assert.ok(result.review.ranks.every(n=>n>=0&&n<=5));
 }
 assert.deepEqual(reviewTalentBuild(trained(),'rex',{kind:'template',id:'striker'}).review.ranks,[5,0,5]);
 assert.deepEqual(reviewTalentBuild(trained(),'rex',{kind:'template',id:'bulwark'}).review.ranks,[0,5,5]);
});
test('free reallocation and reset change only the chosen individual’s current talent allocation',()=>{
 const save=trained(),before=structuredClone(save),planned=choose(save,[4,3,3]),result=applyTalentBuild(save,planned);assert.equal(result.ok,true);
 const expected=structuredClone(save);expected.dinos.find(d=>d.id==='rex').talents={ferocity:4,fortitude:3,instinct:3};assert.deepEqual(result.save,expected);assert.deepEqual(save,before);
 const reset=applyTalentBuild(result.save,choose(result.save,[0,0,0]));assert.equal(reset.ok,true);assert.equal(reset.review.unspent,10);assert.deepEqual(reset.save,save);
});
test('a saved build produces exactly the combat power of the same existing one-point talent investments',()=>{
 const save=trained();let manual=save;
 for(const [branch,count] of [['ferocity',4],['fortitude',3],['instinct',3]])for(let i=0;i<count;i++)manual=assignTalent(manual,'rex',branch).save;
 const applied=applyTalentBuild(save,choose(save,[4,3,3])).save;
 assert.deepEqual(applied.dinos,manual.dinos);
 const power=s=>combatPower(s.dinos.filter(d=>s.active.includes(d.id)),s.inventory,s.camp,s.ascension);
 assert.equal(power(applied),power(manual));assert.ok(power(applied)>power(save));
});
test('invalid ranks, unavailable companions and unearned points cannot be applied',()=>{
 for(const ranks of [[6,0,0],[5,5,1],[-1,0,0],[1.5,0,0],['1',0,0],[NaN,0,0],[0,0],[Infinity,0,0]])assert.equal(choose(trained(),ranks).ok,false);
 assert.equal(choose(trained(1),[1,0,0]).ok,false);assert.equal(reviewTalentBuild(trained(),'missing',custom([0,0,0])).ok,false);assert.equal(reviewTalentBuild(trained(),'spino',custom([0,0,0])).ok,false);
 assert.equal(applyTalentBuild(trained(),null).ok,false);
});
test('three named individual presets save exact ranks without changing current talents, and guard overwrites and deletes',()=>{
 let save=applyTalentBuild(trained(),choose(trained(),[5,0,5])).save;
 for(let slot=0;slot<3;slot++){const result=saveCurrentTalentBuild(save,'rex',slot,'  Hunt   '+slot+'  ',null);assert.equal(result.ok,true);assert.deepEqual(result.save.dinos,save.dinos);save=result.save;}
 const builds=save.companionChronicle.records.rex.builds;assert.equal(builds.length,3);assert.equal(builds[0].name,'Hunt 0');assert.deepEqual(builds[0].ranks,[5,0,5]);
 assert.equal(saveCurrentTalentBuild(save,'rex',3,'Extra',null).ok,false);assert.equal(saveCurrentTalentBuild(save,'rex',0,'Overwrite',null).ok,false);assert.equal(removeTalentBuild(save,'rex',0,null).ok,false);
 assert.equal(saveCurrentTalentBuild(save,'rex',0,'<bad>',talentBuildToken(builds[0])).ok,false);
 const removed=removeTalentBuild(save,'rex',0,talentBuildToken(builds[0]));assert.equal(removed.ok,true);assert.deepEqual(removed.save.dinos,save.dinos);assert.equal(removed.save.companionChronicle.records.rex.builds.length,2);
});
test('saved plans are not silently expanded or reduced as point availability changes',()=>{
 let save=applyTalentBuild(trained(20),choose(trained(20),[2,0,0])).save;save=saveCurrentTalentBuild(save,'rex',0,'Early hunt',null).save;
 save.dinos.find(d=>d.id==='rex').level=100;const plan=reviewTalentBuild(save,'rex',{kind:'saved',slot:0});assert.equal(plan.review.spent,2);assert.equal(plan.review.unspent,8);
 save.dinos.find(d=>d.id==='rex').level=10;assert.equal(reviewTalentBuild(save,'rex',{kind:'saved',slot:0}).ok,false);assert.deepEqual(save.companionChronicle.records.rex.builds[0].ranks,[2,0,0]);
});
test('review survives unrelated clocks and spending but rejects changed allocations, point budgets, preset revisions and tampering',()=>{
 const save=trained(),plan=choose(save,[5,5,0]),later={...save,bones:0,lastSave:now+86400000};assert.equal(applyTalentBuild(later,plan).ok,true);
 const changed=structuredClone(save);changed.dinos.find(d=>d.id==='rex').talents.ferocity=1;assert.equal(applyTalentBuild(changed,plan).ok,false);
 changed.dinos.find(d=>d.id==='rex').level=90;assert.equal(applyTalentBuild(changed,plan).ok,false);
 assert.equal(applyTalentBuild(save,{...plan,review:{...plan.review,ranks:[0,5,5]}}).ok,false);
 const saved=saveCurrentTalentBuild(save,'rex',0,'Original',null).save,preview=reviewTalentBuild(saved,'rex',{kind:'saved',slot:0});
 const renamed=saveCurrentTalentBuild(saved,'rex',0,'Changed',talentBuildToken(saved.companionChronicle.records.rex.builds[0])).save;assert.equal(applyTalentBuild(renamed,preview).ok,false);
});
test('battles and all frozen crew assignments block reallocation through collection, while saving metadata remains possible',()=>{
 const save=trained(),plan=choose(save,[5,0,5]);
 for(const context of [{battleActive:true},{battlePreparing:true}])assert.equal(applyTalentBuild(save,plan,context).ok,false);
 for(const patch of [{missions:{active:[{members:['rex'],status:'ready'}]}},{operations:{active:{crew:['rex'],status:'ready'}}},{dungeons:{active:{crew:['rex'],status:'failed'}}},{ancientHunts:{active:{snapshot:{crew:['rex']},status:'ready'}}}]){
  const assigned={...save,...patch};assert.equal(applyTalentBuild(assigned,plan).ok,false);assert.equal(saveCurrentTalentBuild(assigned,'rex',0,'For later',null).ok,true);
 }
 assert.equal(applyTalentBuild({...save,missions:{active:[{members:['tri']}]}},plan).ok,true);
});
test('action bridge reads the latest save and rechecks battle and allocation guards inside the actual state update',()=>{
 const save=trained(),planned=choose(save,[5,0,5]);let committed=save,context={};
 const action={type:'apply',id:'rex',planned};
 talentBuildAction({action,readSave:()=>save,readContext:()=>context,setSave:update=>{context={battleActive:true};committed=update(save);}});assert.equal(committed,save);
 context={};const changed=structuredClone(save);changed.dinos.find(d=>d.id==='rex').talents.fortitude=1;
 talentBuildAction({action,readSave:()=>save,readContext:()=>context,setSave:update=>{committed=update(changed);}});assert.equal(committed,changed);
 let updates=0;assert.equal(talentBuildAction({action,readSave:()=>changed,setSave:()=>updates++}).ok,false);assert.equal(updates,0);
 assert.equal(talentBuildAction({action:{...action,id:'tri'},readSave:()=>save,setSave:()=>updates++}).ok,false);
});
test('normalization rejects malformed plans without coercing them, preserves identities and clones saved ranks',()=>{
 const valid={slot:2,name:'Unicode 龍',ranks:[5,5,0]},raw=[valid,{...valid,name:'Duplicate'},{slot:0,name:'Valid',ranks:[1,1,1]},{slot:1,name:'<bad>',ranks:[0,0,0]},{slot:1,name:'Too many',ranks:[5,5,5]}];
 const normalized=normalizeTalentBuilds(raw);assert.deepEqual(normalized.map(b=>b.slot),[0,2]);normalized[1].ranks[0]=0;assert.equal(valid.ranks[0],5);
});
test('saved talent plans survive new deeds, restore and device backup/import without changing earned titles or currencies',()=>{
 let save=saveCurrentTalentBuild(trained(),'rex',0,'Guardian build',null).save;save=recordCompanionDeed(save,{kind:'campaign',sourceId:'talent-test',target:'Compys',crew:['rex'],at:now});
 const before=structuredClone(save.companionChronicle),loaded=restore(save,now);assert.deepEqual(loaded.companionChronicle,before);
 const backup=createDeviceBackup(loaded),source=JSON.parse(backup.contents),inspected=inspectSaveImport(source,backup.contents,now);assert.deepEqual(inspected.restored.companionChronicle,before);
});
test('Sanctuary stat cards include existing talent multipliers without altering the companion’s base stats',()=>{
 const save=trained(),dino=save.dinos.find(d=>d.id==='rex'),before=structuredClone(dino),plain=companionCardStats(dino,save.inventory),trainedDino={...dino,talents:{ferocity:5,fortitude:5,instinct:0}},after=companionCardStats(trainedDino,save.inventory);
 const gear=equipmentStats(dino.id,save.inventory);assert.ok(Math.abs(after.attack-gear.attack-(plain.attack-gear.attack)*1.3)<=1);assert.ok(Math.abs(after.hp-gear.hp-(plain.hp-gear.hp)*1.4)<=1);assert.deepEqual(dino,before);
});
