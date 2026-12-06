import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {ACTIVITIES,SKILLS,SKILL_CAP,OFFLINE_CAP_MS,freshCampSkills,normalizeCampSkills,skillProgress,masteryProgress,gatheringPreview,collectGathering,selectGatheringActivity,xpForLevel} from '../src/campSkills.js';
const now=Date.UTC(2026,9,21,10),minute=60000;
const fresh=()=>newSave(now);
test('Supply Weekend doubles only cycles completed inside the event, even when collected later',()=>{
 const end=Date.parse('2026-12-06T14:00:00Z');
 const save=newSave(end-2*minute);
 const full=collectGathering(save,end+minute);
 assert.equal(full.preview.cycles,3);
 assert.equal(full.preview.reward.bones,40);
 assert.equal(full.preview.xp,30);
 const early=collectGathering(save,end-minute);
 const later=collectGathering(early.save,end+minute);
 assert.equal(later.save.bones,full.save.bones);
 assert.deepEqual(later.save.campSkills,full.save.campSkills);
});
test('six skills and nine real locations have bounded unlocks and valid outputs',()=>{
 assert.equal(SKILLS.length,6);assert.equal(ACTIVITIES.length,9);
 assert.equal(new Set(ACTIVITIES.map(a=>a.id)).size,9);
 for(const key of ['fossils','forage','stone'])assert.deepEqual(ACTIVITIES.filter(a=>a.skill===key).map(a=>a.level),[1,10,25]);
 assert.equal(skillProgress({xp:0}).level,1);
 assert.equal(skillProgress({xp:xpForLevel(2)}).level,2);
 assert.equal(skillProgress({xp:xpForLevel(50)}).level,50);assert.equal(skillProgress({xp:xpForLevel(99)}).level,99);
 assert.equal(skillProgress({xp:1e20}).level,99);
 assert.equal(masteryProgress({actions:49}).gatherPercent,0);
 assert.equal(masteryProgress({actions:50}).gatherPercent,10);
 assert.equal(masteryProgress({actions:250}).gatherPercent,20);
 assert.equal(masteryProgress({actions:1000}).gatherPercent,30);
});
test('preview and navigation award nothing, including unclaimed level increases',()=>{
 const s=fresh(),before=JSON.stringify(s);
 const v=gatheringPreview(s,now+5*minute);
 assert.equal(v.cycles,5);assert.equal(v.reward.bones,50);assert.equal(v.xp,50);assert.equal(v.fromLevel,1);assert.equal(v.toLevel,2);
 assert.equal(JSON.stringify(s),before);
 assert.equal(collectGathering(s,now+minute-1).ok,false);
 const claimed=collectGathering(s,now+5*minute);assert.equal(claimed.ok,true);
 assert.equal(claimed.save.bones,s.bones+50);assert.equal(skillProgress(claimed.save.campSkills.skills.fossils).level,2);
 assert.equal(collectGathering(claimed.save,now+5*minute).ok,false);
});
test('frequent collections equal one offline collection across mastery boundaries for every skill',()=>{
 for(const job of ['fossils','forage','stone']){
  const s={...fresh(),idle:{...fresh().idle,job}},original=JSON.stringify(s);
  let piecewise=s;
  for(let t=37*1000;t<=OFFLINE_CAP_MS;t+=37000){const r=collectGathering(piecewise,now+t);if(r.ok)piecewise=r.save;}
  const remainder=collectGathering(piecewise,now+OFFLINE_CAP_MS);if(remainder.ok)piecewise=remainder.save;
  const once=collectGathering(s,now+OFFLINE_CAP_MS).save;
  assert.equal(piecewise.bones,once.bones,job);assert.equal(piecewise.idle.herbs,once.idle.herbs,job);assert.equal(piecewise.idle.stones,once.idle.stones,job);
  assert.deepEqual(piecewise.campSkills,once.campSkills,job);
  assert.equal(JSON.stringify(s),original);
 }
});
test('twelve hour offline limit cannot be claimed repeatedly, partial cycles are preserved',()=>{
 const s=fresh();const first=collectGathering(s,now+20*3600000);
 assert.equal(first.preview.cycles,12*60);assert.equal(first.preview.capReached,true);
 assert.equal(first.save.idle.last,now+20*3600000);
 assert.equal(collectGathering(first.save,now+20*3600000).ok,false);
 const small=collectGathering(s,now+90000);
 assert.equal(small.save.campSkills.partial.bonefield,30000);
 assert.equal(collectGathering(small.save,now+120000).preview.cycles,1);
});
test('switching stores unfinished work separately and never grants time that was not worked',()=>{
 let s=fresh();s=selectGatheringActivity(s,'fern-trail',now+30000).save;
 assert.equal(s.campSkills.partial.bonefield,30000);assert.equal(s.bones,450);
 s=selectGatheringActivity(s,'bonefield',now+60000).save;
 assert.equal(s.campSkills.partial['fern-trail'],30000);
 const result=collectGathering(s,now+90000);assert.equal(result.preview.cycles,1);assert.equal(result.save.bones,460);assert.equal(result.save.idle.herbs,0);
 const no=selectGatheringActivity(result.save,'bonefield',now+120000);assert.equal(no.ok,false);
});
test('unknown and locked locations do not collect or discard pending resources',()=>{
 const s=fresh(),before=JSON.stringify(s);
 assert.equal(selectGatheringActivity(s,'unknown',now+minute).ok,false);
 assert.equal(selectGatheringActivity(s,'titan-grave',now+minute).ok,false);
 assert.equal(JSON.stringify(s),before);
 s.campSkills.skills.fossils.xp=xpForLevel(10);
 const selected=selectGatheringActivity(s,'amber-bed',now+minute);assert.equal(selected.ok,true);assert.equal(selected.save.bones,460);
 assert.equal(gatheringPreview(selected.save,now+2*minute).reward.bones,15);
});
test('clock moving backwards cannot rewind the payout cursor',()=>{
 const claimed=collectGathering(fresh(),now+2*minute).save;
 assert.equal(collectGathering(claimed,now+minute).ok,false);
 const switched=selectGatheringActivity(claimed,'fern-trail',now+minute);
 assert.equal(switched.save.idle.last,now+2*minute);
 assert.equal(gatheringPreview(switched.save,now+2*minute).reward.herbs,0);
 assert.throws(()=>gatheringPreview(fresh(),NaN),TypeError);
});
test('legacy saves acquire skill defaults without resetting balances, upgrades, stage or inventory',()=>{
 const old=fresh();delete old.campSkills;delete old.workshop;
 old.bones=93212;old.stage=1500;old.idle.guard=7;old.idle.claws=9;old.idle.herbs=45;
 const migrated=restore(old);
 assert.deepEqual(migrated.campSkills,freshCampSkills());assert.equal(migrated.bones,93212);assert.equal(migrated.stage,1500);
 assert.equal(migrated.idle.guard,7);assert.equal(migrated.idle.claws,9);assert.equal(migrated.idle.herbs,45);
 assert.deepEqual(migrated.inventory,old.inventory);assert.deepEqual(migrated.claimed,old.claimed);
});
test('skill state normalization rejects invalid data and preserves valid level/mastery/remainders',()=>{
 const raw=freshCampSkills();raw.skills.fossils={xp:xpForLevel(25),actions:500,carry:4};raw.nodes.fossils='titan-grave';raw.partial['titan-grave']=40000;
 const restored=restore({...fresh(),campSkills:raw});assert.deepEqual(restored.campSkills,raw);
 const normalized=normalizeCampSkills({skills:{forage:{xp:Infinity,actions:-1,carry:99}},nodes:{forage:'bloom-basin'},partial:{'fern-trail':Infinity}});
 assert.equal(normalized.skills.forage.xp,0);assert.equal(normalized.skills.forage.actions,0);assert.equal(normalized.nodes.forage,'fern-trail');
 assert.equal(Object.keys(normalized.partial).length,0);
});
