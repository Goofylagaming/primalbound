import test from 'node:test';import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {SKILLS,GATHERING,SKILL_CAP,IDLE_CAP_MS,freshSkills,normalizeSkills,skillLevel,skillProgress,xpForLevel,actionMastery,restoreCamp,previewGathering,collectGathering,switchGathering,activeGathering} from '../src/campSkills.js';
const now=Date.UTC(2026,9,21,9);
function fresh(job='fossils'){const s=newSave(now);s.idle.job=job;return s;}
test('skills begin at level one; integer XP thresholds and cap are exact',()=>{
 for(let level=1;level<=SKILL_CAP;level++){
  assert.equal(skillLevel(xpForLevel(level)),level);
  if(level>1)assert.equal(skillLevel(xpForLevel(level)-1),level-1);
 }
 assert.equal(skillLevel(-100),1);assert.equal(skillLevel(Infinity),1);
 assert.equal(skillLevel(1e10),50);assert.equal(skillProgress(1e10).percent,100);
 assert.equal(skillProgress(2300).remaining,450);
 assert.deepEqual(Object.keys(freshSkills().xp),SKILLS.map(s=>s.id));
});
test('preview is pure and grants XP only for fully completed cycles',()=>{
 const s=fresh(),before=JSON.stringify(s);
 let q=previewGathering(s,now+59999);assert.equal(q.cycles,0);assert.equal(q.xpGain,0);assert.equal(q.hasRewards,false);
 assert.equal(collectGathering(s,now+59999).ok,false);
 q=previewGathering(s,now+65000);assert.equal(q.bones,10);assert.equal(q.xpGain,10);assert.equal(q.partial,5000);
 assert.equal(JSON.stringify(s),before);
 const r=collectGathering(s,now+65000);assert.equal(r.save.bones,s.bones+10);assert.equal(r.save.skills.xp.fossils,10);
 assert.equal(r.save.idle.last,now+60000);assert.equal(collectGathering(r.save,now+65000).ok,false);
 assert.equal(previewGathering(r.save,now+120000).cycles,1);
});
test('quarrying never discards partial two-minute cycles on early collection',()=>{
 const s=fresh('stone');assert.equal(collectGathering(s,now+60000).ok,false);
 assert.equal(previewGathering(s,now+119999).cycles,0);
 const r=collectGathering(s,now+130000);assert.equal(r.stones,1);assert.equal(r.save.idle.last,now+120000);
 assert.equal(previewGathering(r.save,now+240000).stones,1);
});
test('gathering offline rewards stop at eight hours and cannot be claimed twice',()=>{
 const s=fresh(),time=now+IDLE_CAP_MS*2+18000;
 const r=collectGathering(s,time);assert.equal(r.cycles,480);assert.equal(r.save.skills.xp.fossils,4800);
 assert.equal(collectGathering(r.save,time).ok,false);
 assert.equal(previewGathering(r.save,time+60000).cycles,1);
});
test('mastery thresholds take effect on subsequent actions, not retroactively',()=>{
 const s=fresh('forage');s.skills.actions['forager-route']=49;
 let r=collectGathering(s,now+60000);assert.equal(r.herbs,1);assert.equal(r.save.skills.remainders['forager-route'],0);
 r=collectGathering(r.save,now+120000);assert.equal(r.herbs,1);assert.equal(r.save.skills.remainders['forager-route'],1);
 assert.equal(actionMastery(49).bonus,0);assert.equal(actionMastery(50).bonus,10);assert.equal(actionMastery(250).bonus,20);assert.equal(actionMastery(1000).bonus,30);
});
test('one large collection exactly matches frequent collections across mastery milestones',()=>{
 const s=fresh('forage');s.skills.actions['forager-route']=990;s.skills.remainders['forager-route']=7;
 let frequent=s;for(let i=1;i<=120;i++)frequent=collectGathering(frequent,now+i*60000).save;
 const bulk=collectGathering(s,now+120*60000).save;
 assert.equal(frequent.idle.herbs,bulk.idle.herbs);assert.deepEqual(frequent.skills,bulk.skills);assert.equal(frequent.idle.last,bulk.idle.last);
});
test('switching saves each location’s partial cycle without transferring it into another',()=>{
 const s=fresh(),t=now+30000;
 const a=switchGathering(s,'ancient-stone',t);assert.equal(a.ok,true);assert.equal(a.save.skills.progress['fossil-quarry'],30000);
 const b=switchGathering(a.save,'fossil-quarry',t+45000);assert.equal(b.ok,true);assert.equal(b.save.skills.progress['ancient-stone'],45000);
 assert.equal(previewGathering(b.save,t+45000).partial,30000);assert.equal(previewGathering(b.save,t+75000).cycles,1);
 const c=switchGathering(b.save,'ancient-stone',t+75000);assert.equal(c.save.skills.xp.fossils,10);assert.equal(previewGathering(c.save,t+75000).partial,45000);
 assert.equal(previewGathering(c.save,t+150000).cycles,1);
});
test('locked or invalid locations do not spend, collect or alter progress',()=>{
 const s=fresh(),before=JSON.stringify(s);
 assert.equal(switchGathering(s,'amber-bonebeds',now+120000).ok,false);
 assert.equal(switchGathering(s,'bogus',now).ok,false);
 assert.equal(switchGathering(s,'fossil-quarry',now+120000).ok,false);
 assert.equal(JSON.stringify(s),before);
 s.skills.xp.fossils=xpForLevel(10);
 assert.equal(switchGathering(s,'amber-bonebeds',now).ok,true);
});
test('completed cycles collected during a switch may unlock the next location',()=>{
 const s=fresh();s.skills.xp.fossils=xpForLevel(10)-10;
 const r=switchGathering(s,'amber-bonebeds',now+60000);
 assert.equal(r.ok,true);assert.equal(r.save.skills.xp.fossils,xpForLevel(10));assert.equal(r.save.bones,s.bones+10);
 assert.equal(activeGathering(r.save).id,'amber-bonebeds');
});
test('legacy migration preserves supplies but grants no retroactive skill XP',()=>{
 const old=fresh('stone');delete old.skills;old.idle.last=now-250000;
 const s=restore(old,now);assert.equal(s.skills.legacy.stones,2);assert.equal(s.skills.xp.stone,0);assert.equal(s.idle.last,now-10000);
 const again=restore(JSON.parse(JSON.stringify(s)),now);assert.deepEqual(again.skills,s.skills);
 const r=collectGathering(again,now);assert.equal(r.stones,2);assert.equal(r.xpGain,0);assert.equal(r.save.skills.legacy.stones,0);
 assert.equal(collectGathering(restore(r.save,now),now).ok,false);
 assert.equal(collectGathering(r.save,now+110000).xpGain,20);
});
test('legacy eight-hour limit stays unchanged when migrating a long absence',()=>{
 for(const [job,resource,amount] of [['fossils','bones',4800],['forage','herbs',480],['stone','stones',240]]){
  const old=fresh(job);delete old.skills;old.idle.last=now-IDLE_CAP_MS*4;
  const s=restore(old,now);assert.equal(s.skills.legacy[resource],amount);
  assert.equal(collectGathering(s,now).xpGain,0);
 }
});
test('reload preserves unlocked location, pause state, mastery remainder and currencies',()=>{
 let s=fresh('forage');s.skills.xp.forage=xpForLevel(25);s.skills.actions['moonleaf-grove']=265;s.skills.remainders['moonleaf-grove']=7;
 s=switchGathering(s,'moonleaf-grove',now).save;
 s=collectGathering(s,now+90000).save;
 const loaded=restore(JSON.parse(JSON.stringify(s)),now+100000);
 assert.equal(loaded.idle.activity,'moonleaf-grove');assert.deepEqual(loaded.skills,s.skills);assert.equal(loaded.bones,s.bones);assert.equal(loaded.idle.herbs,s.idle.herbs);
});
test('invalid progress and future timestamps cannot generate negative or nonfinite rewards',()=>{
 const s=fresh();s.idle.last=now+1000000;s.skills.progress['forager-route']=Infinity;s.skills.xp.forage=NaN;
 const q=previewGathering(s,now);assert.equal(q.cycles,0);assert.equal(q.nextYield,60000);
 assert.equal(normalizeSkills(s.skills).xp.forage,0);
 const migrated=restoreCamp(s.skills,{...s.idle,job:'fossils',activity:'titan-graveyard'},now);
 assert.equal(migrated.idle.activity,'fossil-quarry');
});
