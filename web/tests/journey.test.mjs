import {PROGRESSION_GOALS,PROGRESSION_CHAPTERS} from '../src/progressionMilestones.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,species} from '../src/game.js';
import {JOURNEY_GOALS,JOURNEY_CHAPTERS,normalizeJourney,journeyView,journeyStats,observeJourney,pinJourney,claimJourney} from '../src/journey.js';
import {xpForLevel} from '../src/campSkills.js';
import {awardGear,equipGear,unequipGear,setGearLocked} from '../src/equipment.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=Date.UTC(2026,9,21,13);
const fresh=()=>newSave(now);
const readySave=()=>({...fresh(),stage:51,wins:100});
const snapshot=s=>JSON.stringify(s);
function setGear(){
 let s=fresh();s=awardGear(s,['fang','hide','relic'].map(slot=>({uid:'journey-'+slot,baseId:'set-twinfang-2-'+slot,level:1,obtainedAt:now})));
 for(const slot of ['fang','hide','relic'])s=equipGear(s,'rex','journey-'+slot).save;
 return s;
}
function freeze(value){if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;}
test('original thirty goals retain five six-goal chapters; fifteen foundations add five three-goal chapters',()=>{
 const added=new Set(PROGRESSION_GOALS.map(g=>g.id)),chapters=new Set(PROGRESSION_CHAPTERS.map(c=>c.id));
 assert.equal(JOURNEY_GOALS.filter(g=>!added.has(g.id)).length,30);
 assert.equal(JOURNEY_GOALS.length,45);assert.equal(new Set(JOURNEY_GOALS.map(g=>g.id)).size,45);
 assert.equal(JOURNEY_CHAPTERS.filter(c=>!chapters.has(c.id)).length,5);
 assert.equal(JOURNEY_CHAPTERS.length,10);
 for(const c of JOURNEY_CHAPTERS)assert.equal(JOURNEY_GOALS.filter(g=>g.chapter===c.id).length,chapters.has(c.id)?3:6);
 for(const g of JOURNEY_GOALS){assert.ok(g.target>0);assert.ok(Number.isSafeInteger(g.reward.bones));assert.ok(g.reward.bones>0);assert.ok(g.activity);}
});
test('a new save has no free earned or claimable milestones',()=>{
 const v=journeyView(fresh());assert.equal(v.complete,0);assert.equal(v.ready.length,0);assert.equal(v.stats.species,3);
 assert.equal(v.stats.highestSkill,1);assert.equal(v.stats.stages,0);assert.equal(v.journal.pinned,null);
});
test('previews recognize recorded progress without mutating or paying a save',()=>{
 const s=freeze(readySave()),before=snapshot(s),v=journeyView(s);
 assert.ok(v.ready.some(g=>g.id==='beyond-canopy'));assert.ok(v.ready.some(g=>g.id==='battle-tested'));
 assert.equal(snapshot(s),before);assert.equal(s.journey.earned.length,0);
});
test('observation is immutable and idempotent, preserving resources and all other fields',()=>{
 const s=freeze(readySave()),before=snapshot(s),next=observeJourney(s);
 assert.notEqual(next,s);assert.equal(observeJourney(next),next);assert.equal(snapshot(s),before);
 assert.equal(next.inventory,s.inventory);assert.equal(next.campSkills,s.campSkills);assert.equal(next.bones,s.bones);
 assert.equal(observeJourney(null),null);
});
test('claiming pays exactly the advertised reward and rejects repeat attempts',()=>{
 const s=readySave(),g=JOURNEY_GOALS.find(g=>g.id==='first-trail'),r=claimJourney(s,g.id);
 assert.equal(r.ok,true);assert.equal(r.count,1);assert.deepEqual(r.reward,g.reward);assert.equal(r.save.bones,s.bones+g.reward.bones);
 assert.equal(claimJourney(r.save,g.id).ok,false);assert.equal(claimJourney(restore(JSON.parse(snapshot(r.save)),now),g.id).ok,false);
 assert.equal(s.journey.claimed.length,0);
});
test('bulk claims use exact ready totals and are paid once after a save round trip',()=>{
 const s=readySave(),v=journeyView(s),ids=v.ready.map(g=>g.id),r=claimJourney(s,ids);
 assert.equal(r.ok,true);assert.deepEqual(r.reward,v.reward);assert.equal(r.count,ids.length);
 const loaded=restore(JSON.parse(snapshot(r.save)),now);assert.equal(journeyView(loaded).ready.length,0);assert.equal(claimJourney(loaded,ids).ok,false);
});
test('duplicated selections cannot multiply rewards',()=>{
 const s=readySave(),r=claimJourney(s,['first-trail','first-trail']);assert.equal(r.ok,true);assert.equal(r.count,1);assert.equal(r.reward.bones,150);
});
test('unknown, empty or oversized selections are rejected without state changes',()=>{
 const s=readySave(),before=snapshot(s);
 for(const ids of [[],['unknown'],['first-trail',null],{},null,Array(JOURNEY_GOALS.length+1).fill('first-trail')])assert.equal(claimJourney(s,ids).ok,false);
 assert.equal(snapshot(s),before);
});
test('one unearned or already claimed item aborts an entire bulk selection',()=>{
 const s=readySave(),before=snapshot(s);assert.equal(claimJourney(s,['first-trail','wildlands-legend']).ok,false);assert.equal(snapshot(s),before);
 const claimed=claimJourney(s,'first-trail').save,beforeClaimed=snapshot(claimed);
 assert.equal(claimJourney(claimed,['first-trail','beyond-canopy']).ok,false);assert.equal(snapshot(claimed),beforeClaimed);
});
test('invalid and overflowing resource balances cannot consume an earned goal',()=>{
 for(const values of [{bones:Infinity},{essence:NaN},{shards:-1},{bones:Number.MAX_SAFE_INTEGER}]){
  const s={...readySave(),...values},before=snapshot(s);assert.equal(claimJourney(s,'first-trail').ok,false);assert.equal(snapshot(s),before);
 }
});
test('distinct species are not inflated by duplicate records or same-species hatchlings',()=>{
 const s=fresh();s.dinos.push({...s.dinos[0]},{...s.dinos[0],id:'bred-first',speciesId:'rex',generation:1});
 assert.equal(journeyStats(s).species,3);assert.equal(journeyStats(s).offspring,1);
 const extra=s.dinos.find(d=>!d.owned);extra.owned=true;assert.equal(journeyStats(s).species,4);
});
test('unowned and duplicate creatures do not inflate adult progression',()=>{
 const s=fresh();for(const d of s.dinos)d.level=100;
 assert.equal(journeyStats(s).adults,3);s.dinos.push({...s.dinos[0]});assert.equal(journeyStats(s).adults,3);
});
test('gathering and crafting use completed-action records, not funds, timers or queued work',()=>{
 const s=fresh();s.bones=100000000;s.idle.last=now-8*3600000;s.workshop.tonics=500;
 assert.equal(journeyStats(s).gathered,0);assert.equal(journeyStats(s).crafted,0);
 s.campSkills.skills.fossils.actions=25;s.campSkills.skills.forage.actions=20;s.campSkills.skills.stone.actions=5;s.campSkills.skills.crafting.actions=10;
 assert.equal(journeyStats(s).gathered,50);assert.equal(journeyStats(s).crafted,10);
 assert.ok(journeyView(s).ready.some(g=>g.id==='working-workshop'));
});
test('skill milestones check one actual skill level rather than adding low levels together',()=>{
 const s=fresh();for(const k of Object.keys(s.campSkills.skills))s.campSkills.skills[k].xp=xpForLevel(3);
 assert.equal(journeyStats(s).highestSkill,3);assert.ok(!journeyView(s).ready.some(g=>g.id==='skill-ten'));
 s.campSkills.skills.forage.xp=xpForLevel(25);assert.equal(journeyStats(s).highestSkill,25);
 assert.ok(journeyView(s).ready.some(g=>g.id==='skill-twenty-five'));
});
test('gear milestones require valid distinct items and completed upgrades',()=>{
 const s=fresh();for(const i of s.inventory.items){i.locked=true;i.level=5;}
 s.inventory.items.push({...s.inventory.items[0]},{uid:'unknown',baseId:'no-such-item',level:10,locked:true});
 assert.equal(journeyStats(s).lockedGear,3);assert.equal(journeyStats(s).gearLevel,5);
 assert.ok(!journeyView(s).ready.some(g=>g.id==='masterwork'));
});
test('an earned set milestone survives unequipping, reloads and collection later',()=>{
 let s=observeJourney(setGear());assert.ok(s.journey.earned.includes('complete-set'));
 s=unequipGear(s,'rex','relic').save;s=restore(JSON.parse(snapshot(s)),now);
 assert.equal(journeyStats(s).completeSets,0);assert.ok(journeyView(s).ready.some(g=>g.id==='complete-set'));
 assert.equal(claimJourney(s,'complete-set').ok,true);
});
test('split set pieces never count as a complete set on one creature',()=>{
 let s=setGear();s=unequipGear(s,'rex','relic').save;s=equipGear(s,'tri','journey-relic').save;
 assert.equal(journeyStats(s).completeSets,0);assert.equal(claimJourney(s,'complete-set').ok,false);
});
test('earned locks remain recorded after unlocking gear',()=>{
 let s=fresh();for(const i of s.inventory.items)s=setGearLocked(s,i.uid,true).save;
 s=observeJourney(s);s=setGearLocked(s,s.inventory.items[0].uid,false).save;
 assert.equal(journeyStats(s).lockedGear,2);assert.equal(claimJourney(s,'careful-keeper').ok,true);
});
test('Titans count distinct cleared biomes and hybrid goals need owned hybrids',()=>{
 const s=fresh(),biome=Object.keys(s.titans.clears)[0];s.titans.clears[biome]=10;
 assert.equal(journeyStats(s).titans,1);assert.equal(journeyStats(s).hybrids,0);
 s.dinos.find(d=>d.id.startsWith('hybrid-')).owned=true;assert.equal(journeyStats(s).hybrids,1);
});
test('pinning survives restoration, changes no progress and clears when its reward is claimed',()=>{
 const s=readySave(),r=pinJourney(s,'first-trail');assert.equal(r.ok,true);assert.equal(r.save.bones,s.bones);
 const loaded=restore(JSON.parse(snapshot(r.save)),now);assert.equal(journeyView(loaded).focus.id,'first-trail');
 const claimed=claimJourney(loaded,'first-trail').save;assert.equal(claimed.journey.pinned,null);
 assert.equal(pinJourney(claimed,'first-trail').ok,false);assert.equal(pinJourney(s,'unknown').ok,false);
 assert.equal(pinJourney(loaded,null).save.journey.pinned,null);
});
test('normalization removes unknown IDs, deduplicates and preserves claimed as earned',()=>{
 const r=normalizeJourney({earned:['bad','first-trail','first-trail'],claimed:['beyond-canopy','bad'],pinned:'beyond-canopy'});
 assert.deepEqual(r.claimed,['beyond-canopy']);assert.deepEqual(r.earned,['first-trail','beyond-canopy']);assert.equal(r.pinned,null);
 assert.deepEqual(normalizeJourney({earned:{},claimed:'first-trail',pinned:'bad'}),{version:1,earned:[],claimed:[],pinned:null});
});
test('old saves enroll conservatively, preserve live progression fields and pass cloud validation',()=>{
 const s=readySave();delete s.journey;
 const loaded=observeJourney(restore(JSON.parse(snapshot(s)),now));
 assert.ok(loaded.journey.earned.includes('beyond-canopy'));assert.equal(loaded.journey.claimed.length,0);
 assert.deepEqual(loaded.campSkills,s.campSkills);assert.deepEqual(loaded.workshop,s.workshop);assert.deepEqual(loaded.inventory,s.inventory);
 assert.equal(validateCloudSave(loaded),null);assert.equal(loaded.stage,s.stage);assert.equal(loaded.bones,s.bones);
});
test('a new campaign has no previous milestone claims or pinned goals',()=>{
 const previous=claimJourney(readySave(),'first-trail').save;assert.ok(previous.journey.claimed.length);
 const reset=fresh();assert.deepEqual(reset.journey,{version:1,earned:[],claimed:[],pinned:null});assert.equal(journeyView(reset).ready.length,0);
});
test('weekly reset cannot reset permanent milestone rewards',()=>{
 const s=claimJourney(readySave(),'first-trail').save;const loaded=restore(JSON.parse(snapshot(s)),now+7*86400000);
 assert.ok(loaded.journey.claimed.includes('first-trail'));assert.equal(claimJourney(loaded,'first-trail').ok,false);
});
test('future timers and malformed finite counters do not generate milestone credit',()=>{
 const s=fresh();s.wins=Infinity;s.stage=NaN;s.campSkills.skills.forage.actions=Infinity;
 const v=journeyView(s);assert.equal(v.stats.wins,0);assert.equal(v.stats.stages,0);assert.equal(v.stats.gathered,0);
});
