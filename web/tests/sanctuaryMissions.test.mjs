import {DUNGEONS,dungeonFloors} from "../src/dungeonCatalog.js";
import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,species,encounters,biomes} from '../src/game.js';
import {SANCTUARY_MISSIONS,freshMissions,normalizeMissions,restoreMissions,missionSlots,missionAwayIds,missionCrewReason,missionView,quoteMission,dispatchMission,recallMission,missionJobToken,collectMissions,missionPartyConflict,missionMastery} from '../src/sanctuaryMissions.js';
import {togglePackMember,storePackPreset,applyPackPreset,packPresetsView} from '../src/packPresets.js';
import {breedingPlan,breedEgg} from '../src/breeding.js';
import {createBattle} from '../src/combatV2.js';
import {repeatStage} from '../src/progression.js';
import {reviewDungeonRun} from '../src/dungeonRuns.js';
import {challengeTitan} from '../src/titanActions.js';
import {sanctuaryView} from '../src/sanctuaryView.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=Date.UTC(2026,9,22,5),minute=60000;
const fresh=()=>{const s=newSave(now);s.active=['tri'];return s;};
const roundtrip=s=>restore(JSON.parse(JSON.stringify(s)),now);
const snapshot=s=>JSON.stringify(s);
function send(s=fresh(),route='fernwood-foraging',crew=['raptor'],time=now){
 const q=quoteMission(s,route,crew,species,time);assert.equal(q.ok,true,q.reason);
 const r=dispatchMission(s,route,crew,q.token,species,time);assert.equal(r.ok,true,r.reason);return r;
}
function freeze(o){if(o&&typeof o==='object'){Object.freeze(o);for(const v of Object.values(o))freeze(v);}return o;}
test('Supply Weekend mission terms survive reload and collection after the event',()=>{
 const end=Date.parse('2026-12-06T14:00:00Z'),route='fernwood-foraging',crew=['raptor'];
 const save=fresh(),during=quoteMission(save,route,crew,species,end-1),after=quoteMission(save,route,crew,species,end);
 assert.ok(during.supplyWeekend);
 assert.equal(dispatchMission(save,route,crew,during.token,species,end).ok,false);
 const sent=send(save,route,crew,end-1),reloaded=roundtrip(sent.save);
 assert.deepEqual(missionView(reloaded,end).jobs[0].reward,during.reward);
 const collected=collectMissions(reloaded,sent.job.id,sent.job.readyAt);
 assert.ok(collected.ok);
 assert.deepEqual(collected.reward,Object.fromEntries(Object.entries(after.reward).map(([key,amount])=>[key,amount*2])));
 assert.equal(collectMissions(collected.save,sent.job.id,sent.job.readyAt).ok,false);
});
test('four bounded routes retain original edition-one supply definitions',()=>{
 assert.equal(SANCTUARY_MISSIONS.length,8);assert.deepEqual(SANCTUARY_MISSIONS.map(m=>m.minutes),[15,30,60,120,240,480,240,480]);
 assert.deepEqual(SANCTUARY_MISSIONS.map(m=>m.stage),[1,51,251,1001,2001,4001,6001,8001]);
 for(const m of SANCTUARY_MISSIONS)assert.deepEqual(Object.keys(m.reward),['bones','herbs','stones']);
});
test('old saves receive no retroactive supplies, assignments or completion credit',()=>{
 const s=fresh();delete s.missions;const r=roundtrip(s);assert.deepEqual(r.missions,freshMissions());assert.equal(r.bones,s.bones);
 assert.deepEqual(r.campSkills,s.campSkills);assert.deepEqual(r.workshop,s.workshop);assert.deepEqual(r.inventory,s.inventory);
});
test('preview and dispatch do not mutate inputs or grant rewards, XP or contracts',()=>{
 const s=freeze(fresh()),before=snapshot(s);const result=send(s);
 assert.equal(snapshot(s),before);assert.equal(result.save.bones,s.bones);assert.equal(result.save.idle,s.idle);assert.equal(result.save.stamina,s.stamina);
 for(const field of ['dinos','inventory','campSkills','weekly','journey','hatchery','active','genetics','packPresets'])assert.equal(result.save[field],s[field]);
});
test('dispatch accepts only one or two distinct owned reserve identities',()=>{
 const s=fresh();for(const ids of [[],['rex','rex'],['rex','raptor','tri'],['missing'],[null],{},['carno']])assert.equal(quoteMission(s,'fernwood-foraging',ids,species,now).ok,false);
 assert.equal(quoteMission(s,'fernwood-foraging',['tri'],species,now).ok,false);
 assert.equal(send(s).save.active[0],'tri');
});
test('all-active new accounts must free or recruit reserve companions first',()=>{
 const s=newSave(now);for(const id of s.active)assert.match(missionCrewReason(s,id,now),/active battle party/);
 assert.equal(quoteMission(s,'fernwood-foraging',['rex'],species,now).ok,false);
});
test('route stage locks and unknown definitions are checked before dispatch',()=>{
 const s=fresh();assert.equal(quoteMission(s,'fossil-recovery',['rex'],species,now).ok,false);
 assert.equal(quoteMission(s,'unknown',['rex'],species,now).ok,false);
 s.stage=51;assert.equal(send(s,'fossil-recovery',['rex']).ok,true);
});
test('growth, preferred role and pair bonuses are exact, capped and rounded down',()=>{
 const s=fresh();for(const d of s.dinos)d.level=100;
 const defs=species.map(d=>({...d,role:'Support'}));
 const q=quoteMission(s,'fernwood-foraging',['rex','raptor'],defs,now);
 assert.equal(q.bonus,40);assert.deepEqual(q.breakdown,{growth:20,role:10,team:10,mastery:0});assert.deepEqual(q.reward,{bones:56,herbs:8,stones:0});
 const primeSave={...s,dinos:s.dinos.map(d=>({...d,prime:true,primeGrowth:100}))};
 const primeQ=quoteMission(primeSave,'fernwood-foraging',['rex','raptor'],defs,now);
 assert.equal(primeQ.bonus,40);assert.deepEqual(primeQ.breakdown,{growth:20,role:10,team:10,mastery:0});
 const one=quoteMission(s,'fernwood-foraging',['rex'],defs,now);assert.equal(one.bonus,25);
});
test('dispatch confirmation rejects stale crew stats, terms and tokens',()=>{
 const s=fresh(),q=quoteMission(s,'fernwood-foraging',['raptor'],species,now);
 assert.equal(dispatchMission(s,'fernwood-foraging',['raptor'],'bad',species,now).ok,false);
 const changed={...s,dinos:s.dinos.map(d=>d.id==='raptor'?{...d,level:100}:d)};
 assert.equal(dispatchMission(changed,'fernwood-foraging',['raptor'],q.token,species,now).ok,false);
 assert.equal(dispatchMission(s,'fernwood-foraging',['raptor'],q.token,species,now+1000).ok,true);
});
test('the same confirmation cannot dispatch twice, even with a second slot available',()=>{
 const s=fresh();s.missions.completed=5;const q=quoteMission(s,'fernwood-foraging',['raptor'],species,now);
 const first=dispatchMission(s,'fernwood-foraging',['raptor'],q.token,species,now);
 assert.equal(dispatchMission(first.save,'fernwood-foraging',['raptor'],q.token,species,now).ok,false);
});
test('slot unlocks require collected completions at five and twenty, not currency or recalls',()=>{
 assert.equal(missionSlots(0),1);assert.equal(missionSlots(4),1);assert.equal(missionSlots(5),2);assert.equal(missionSlots(19),2);assert.equal(missionSlots(20),3);assert.equal(missionSlots(Infinity),1);
 let s=fresh();s.missions.completed=4;const r=send(s);s=collectMissions(r.save,r.job.id,now+15*minute).save;assert.equal(missionView(s,now).slots,2);
 s.missions.completed=19;const next=send(s);s=collectMissions(next.save,next.job.id,now+15*minute).save;assert.equal(missionView(s,now).slots,3);
});
test('all occupied slots block additional assignments without removing or spending anything',()=>{
 const r=send();const before=snapshot(r.save);assert.equal(quoteMission(r.save,'fernwood-foraging',['rex'],species,now).ok,false);assert.equal(snapshot(r.save),before);
});
test('away companions cannot join another assignment or return through a saved pack',()=>{
 let s=fresh();s.missions.completed=5;s=storePackPreset(s,'Hunt',['tri','raptor']).save;const r=send(s);
 assert.equal(quoteMission(r.save,'fernwood-foraging',['raptor'],species,now).ok,false);
 assert.equal(togglePackMember(r.save,'raptor').ok,false);
 const p=packPresetsView(r.save).slots[0];assert.deepEqual(p.away,['raptor']);assert.equal(applyPackPreset(r.save,p.id,p.token).ok,false);
});
test('early claims and invalid clocks preserve the whole pending assignment',()=>{
 const r=send(),before=snapshot(r.save);
 for(const t of [now+15*minute-1,now-10000,NaN,Infinity])assert.equal(collectMissions(r.save,r.job.id,t).ok,false);
 assert.equal(snapshot(r.save),before);assert.equal(missionView(r.save,now-10000).jobs[0].progress,0);
});
test('collection pays advertised supplies once and releases reserved companions',()=>{
 const r=send(),c=collectMissions(r.save,r.job.id,now+15*minute);
 assert.equal(c.ok,true);assert.deepEqual(c.reward,r.reward);assert.equal(c.save.bones,r.save.bones+r.reward.bones);
 assert.equal(c.save.idle.herbs,r.save.idle.herbs+r.reward.herbs);assert.equal(c.save.missions.completed,1);assert.equal(missionAwayIds(c.save).size,0);
 assert.equal(collectMissions(c.save,r.job.id,now+15*minute).ok,false);assert.equal(togglePackMember(c.save,'raptor').ok,true);
});
test('a long absence completes only the booked assignment, never repeats it',()=>{
 const r=send(),c=collectMissions(r.save,r.job.id,now+7*86400000);assert.equal(c.count,1);assert.deepEqual(c.reward,r.reward);assert.equal(c.save.missions.active.length,0);
});
test('collection does not advance stages, counters, skills, daily/weekly or Journey rewards',()=>{
 const r=send(),c=collectMissions(r.save,r.job.id,now+15*minute);
 for(const key of ['stage','wins','essence','shards','dinos','stamina','campSkills','workshop','daily','weekly','journey','claimed','genetics','inventory','active'])assert.equal(c.save[key],r.save[key]);
});
test('growing or changing gear during a mission does not inflate its fixed return',()=>{
 const r=send();r.save.dinos=r.save.dinos.map(d=>d.id==='raptor'?{...d,level:100}:d);r.save.inventory.items[0].level=10;
 const c=collectMissions(r.save,r.job.id,now+15*minute);assert.deepEqual(c.reward,r.reward);
});
test('returned teams remain reserved until manually collected',()=>{
 const r=send();assert.equal(missionView(r.save,now+15*minute).ready.length,1);assert.equal(missionCrewReason(r.save,'raptor',now+15*minute),'Away on a Sanctuary Mission.');
});
test('unfinished recall safely returns creatures but awards neither supplies nor completion',()=>{
 const r=send(),c=recallMission(r.save,r.job.id,missionJobToken(r.job),now+minute);assert.equal(c.ok,true);
 assert.equal(c.save.missions.completed,0);assert.equal(c.save.bones,r.save.bones);assert.equal(c.save.dinos,r.save.dinos);assert.equal(c.save.inventory,r.save.inventory);
 assert.equal(missionAwayIds(c.save).size,0);assert.equal(collectMissions(c.save,r.job.id,now+15*minute).ok,false);
});
test('recall refuses ready teams, stale tokens, repeats and invalid clocks',()=>{
 const r=send();assert.equal(recallMission(r.save,r.job.id,'wrong',now).ok,false);
 assert.equal(recallMission(r.save,r.job.id,missionJobToken(r.job),now+15*minute).ok,false);
 assert.equal(recallMission(r.save,r.job.id,missionJobToken(r.job),NaN).ok,false);
 const c=recallMission(r.save,r.job.id,missionJobToken(r.job),now).save;assert.equal(recallMission(c,r.job.id,missionJobToken(r.job),now).ok,false);
});
test('serial identities persist across collection, recall and reload to block stale claims',()=>{
 const first=send();const recalled=recallMission(first.save,first.job.id,missionJobToken(first.job),now).save;
 const second=send(roundtrip(recalled));assert.notEqual(second.job.id,first.job.id);
 assert.equal(collectMissions(second.save,first.job.id,now+15*minute).ok,false);
 assert.equal(recallMission(second.save,first.job.id,missionJobToken(first.job),now).ok,false);
});
test('bulk collection deduplicates IDs and validates all teams atomically',()=>{
 const s=fresh();s.missions.completed=5;const a=send(s);const b=send(a.save,'fernwood-foraging',['rex'],now+minute);
 assert.equal(collectMissions(b.save,[a.job.id,b.job.id],now+15*minute).ok,false);
 assert.equal(collectMissions(b.save,[a.job.id,'missing'],now+16*minute).ok,false);
 const c=collectMissions(b.save,[a.job.id,b.job.id,a.job.id],now+16*minute);assert.equal(c.count,2);assert.equal(c.save.missions.completed,7);assert.equal(c.save.missions.active.length,0);
});
test('corrupt or overflowing resource balances cannot lose pending mission rewards',()=>{
 const r=send();for(const patch of [{bones:Infinity},{bones:Number.MAX_SAFE_INTEGER},{idle:{herbs:NaN,stones:0}},{idle:{herbs:0,stones:-1}}]){
  const s={...r.save,...patch},before=snapshot(s);assert.equal(collectMissions(s,r.job.id,now+15*minute).ok,false);assert.equal(snapshot(s),before);
 }
});
test('missions and exact timestamps survive JSON roundtrip and cloud validation',()=>{
 const r=send();const loaded=roundtrip(r.save);assert.deepEqual(loaded.missions,r.save.missions);assert.equal(validateCloudSave(loaded),null);
 const c=collectMissions(loaded,r.job.id,now+15*minute);assert.equal(c.ok,true);assert.equal(collectMissions(roundtrip(c.save),r.job.id,now+15*minute).ok,false);
});
test('normalization rejects malformed records, duplicate members, IDs and timing',()=>{
 const r=send();for(const bad of [{id:'oops'},{edition:2},{missionId:'unknown'},{bonus:100},{bonus:7},{members:['rex','rex']},{readyAt:r.job.readyAt+1},{startedAt:NaN}])assert.equal(normalizeMissions({...r.save.missions,active:[{...r.job,...bad}]}).active.length,0);
 const n=normalizeMissions({...r.save.missions,completed:20,active:[r.job,r.job,{...r.job,id:'mission-2'}]});assert.equal(n.active.length,1);assert.equal(n.next,3);
});
test('invalid imported mission/active-party overlaps do not steal the party or pay rewards',()=>{
 const r=send();r.save.active=['tri','raptor'];const loaded=roundtrip(r.save);assert.deepEqual(loaded.active,['tri','raptor']);assert.equal(loaded.missions.active.length,0);assert.equal(loaded.bones,r.save.bones);
});
test('missing imported crew invalidates assignment instead of substituting another dinosaur',()=>{
 const s=fresh();s.dinos.find(d=>d.id==='carno').owned=true;const r=send(s,'fernwood-foraging',['carno']);r.save.dinos.find(d=>d.id==='carno').owned=false;
 assert.equal(roundtrip(r.save).missions.active.length,0);assert.equal(collectMissions(r.save,r.job.id,now+15*minute).ok,false);
});
test('resting parents cannot dispatch; dispatched parents cannot start breeding',()=>{
 let s=fresh();s.bones=10000;s.idle.herbs=100;for(const d of s.dinos)d.level=50;s.hatchery.cooldowns.raptor=now+minute;
 assert.equal(quoteMission(s,'fernwood-foraging',['raptor'],species,now).ok,false);
 const r=send(s,'fernwood-foraging',['raptor'],now+minute);
 assert.equal(breedingPlan(r.save,'rex','raptor',species,now+minute).ok,false);assert.equal(breedEgg(r.save,'rex','raptor',species,now+minute).ok,false);
});
test('actual battle, sweep, dungeon and titan entry reject a conflicting assigned companion',()=>{
 const r=send();r.save.active=['tri','raptor'];r.save.stage=501;const party=r.save.dinos.filter(d=>r.save.active.includes(d.id));
 assert.equal(missionPartyConflict(r.save),true);assert.throws(()=>createBattle(encounters[0],party,r.save),/Sanctuary Mission/);
 assert.equal(repeatStage(r.save,encounters[0],1,now).ok,false);
 assert.equal(reviewDungeonRun(r.save,DUNGEONS[0].id,now).ok,false);
 assert.equal(challengeTitan(r.save,0,1e8,biomes,encounters,now).ok,false);
});
test('hatchling identities can dispatch separately without removing their species parent',()=>{
 const s=fresh();s.dinos.push({...s.dinos.find(d=>d.id==='raptor'),id:'bred-missionbaby',speciesId:'raptor',owned:true,generation:1,name:'Scoutlet'});
 const r=send(s,'fernwood-foraging',['bred-missionbaby']);assert.deepEqual([...missionAwayIds(r.save)],['bred-missionbaby']);assert.equal(missionCrewReason(r.save,'raptor',now),'');
 assert.equal(roundtrip(r.save).missions.active[0].members[0],'bred-missionbaby');
});
test('Sanctuary filters separate active, reserved and available companions',()=>{
 const r=send();assert.deepEqual(sanctuaryView(r.save,{filter:'On mission'}).items.map(x=>x.dino.id),['raptor']);
 assert.deepEqual(sanctuaryView(r.save,{filter:'Reserve'}).items.map(x=>x.dino.id),['rex']);
 assert.equal(sanctuaryView(r.save,{filter:'Active pack'}).total,1);
});
test('new campaigns never inherit missions or completed slot unlocks',()=>{
 const s=newSave(now);assert.equal(s.missions.version,1);assert.equal(s.missions.completed,0);assert.equal(s.missions.next,1);assert.deepEqual(s.missions.active,[]);assert.ok(Object.values(s.missions.routes).every(n=>n===0));assert.equal(missionView(s,now).slots,1);
});

test('long expedition routes require both campaign progress and mission experience',()=>{
 const s=fresh();s.stage=9001;s.missions.completed=9;assert.equal(quoteMission(s,'amber-survey',['raptor'],species,now).ok,false);
 s.missions.completed=10;assert.equal(quoteMission(s,'amber-survey',['raptor'],species,now).ok,true);
 s.missions.completed=49;assert.equal(quoteMission(s,'prime-frontier',['raptor'],species,now).ok,false);
 s.missions.completed=50;assert.equal(quoteMission(s,'prime-frontier',['raptor'],species,now).ok,true);
});

test('route mastery improves only future dispatch returns at five fifteen and thirty collections',()=>{
 const s=fresh();s.stage=9001;s.missions.completed=50;for(const runs of [0,4,5,14,15,29,30,100]){s.missions.routes['fernwood-foraging']=runs;const q=quoteMission(s,'fernwood-foraging',['raptor'],species,now),m=missionMastery(s,'fernwood-foraging');assert.equal(q.breakdown.mastery,m.bonus);assert.equal(m.bonus,[0,0,5,5,10,10,15,15][[0,4,5,14,15,29,30,100].indexOf(runs)]);}
});

test('collecting a route increments its mastery once and dispatched rewards remain fixed',()=>{
 const s=fresh(),first=send(s),before=first.reward;first.save.missions.routes['fernwood-foraging']=30;
 const collected=collectMissions(first.save,first.job.id,now+15*minute);assert.equal(collected.ok,true);assert.deepEqual(collected.reward,before);assert.equal(collected.save.missions.routes['fernwood-foraging'],31);
});
