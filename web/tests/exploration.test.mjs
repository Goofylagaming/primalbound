import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {encodeSave} from '../src/saveEncoding.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {freshExploration,readExploration} from '../src/explorationState.js';
import {DISCOVERY_EPOCH as E,DISCOVERY_WINDOW as W,discoveryAt,discoverySlot,explorationCalendar,validateCalendar,RELIC_HUNTS,SEASON_DURATION} from '../src/explorationCatalog.js';
import {reviewExploration,applyExploration,loadExplorationCalendar} from '../src/explorationActions.js';
import {validateDiscovery} from '../src/discoveryReceipts.js';
import {seasonTitleRecord} from '../src/seasonTitleState.js';
import {startOperationNode,resolveOperationNode,extractOperation} from '../src/expeditionOperations.js';
const now=E+120*W+1000;
function fresh(){const s=newSave(now);s.stage=1001;s.idle.herbs=s.idle.stones=100;return s;}
const calendar=(time=now,start=null)=>explorationCalendar(time,start);
const choice=(s,c,extra={})=>({kind:'dispatch',slot:c.slot,region:0,crew:s.active,supply:'none',...extra});
function dispatch(s=fresh(),c=calendar(),extra={}){const r=applyExploration(s,reviewExploration(s,choice(s,c,extra),c),c);assert.equal(r.ok,true,r.reason);return r.save;}
function clear(s,n=3){const id=s.operations.active.id;for(let i=0;i<n;i++){const b=startOperationNode(s,id);assert.equal(b.ok,true,b.reason);const r=resolveOperationNode(b.save,id,true,i,b.save.operations.active.token);assert.equal(r.ok,true,r.reason);s=r.save;}return s;}
const freeze=v=>{if(v&&typeof v==='object'){Object.freeze(v);Object.values(v).forEach(freeze);}return v;};
test('missing older ledger has no points, claims or invented discoveries',()=>{assert.equal(readExploration(undefined).total,0);assert.deepEqual(readExploration(undefined),freshExploration());});
for(const raw of [null,{},[],{...freshExploration(),seen:'1'},{...freshExploration(),steps:[3,0,0]},{...freshExploration(),relics:1},{...freshExploration(),last:Array(21).fill(-1)},{...freshExploration(),last:[0,...Array(19).fill(-1)]},{...freshExploration(),extra:true}])test('strict ledger rejects malformed data '+JSON.stringify(raw),()=>assert.throws(()=>readExploration(raw)));
test('ledger read clones arrays and season and leaves frozen input unchanged',()=>{const s=freshExploration();s.season={start:now,enrolled:now,points:0,claims:0};freeze(s);const copy=readExploration(s);copy.last[0]=1;copy.season.points=1;assert.equal(s.last[0],-1);assert.equal(s.season.points,0);});
for(const offset of [-1,0,W-1,W])test('exact six-hour boundary '+offset,()=>assert.equal(discoverySlot(E+offset),offset<0?-1:Math.floor(offset/W)));
test('every region gets a stable event and old weekends are untouched',()=>{const c=calendar();const rows=Array.from({length:20},(_,region)=>discoveryAt(c.slot,region));assert.equal(new Set(rows.map(r=>r.id)).size,20);assert.deepEqual(rows,Array.from({length:20},(_,region)=>discoveryAt(c.slot,region)));assert.ok(rows.every(r=>r.endsAt-r.startsAt===W));assert.equal(discoveryAt(-1,0),null);assert.equal(discoveryAt(c.slot,20),null);});
test('invalid server clocks cannot review actions',()=>{for(const c of [null,{}, {...calendar(),slot:9},{...calendar(),now:NaN}]){assert.equal(validateCalendar(c),false);assert.equal(reviewExploration(fresh(),{kind:'enroll'},c).ok,false);}});
test('frozen preview changes nothing; dispatch uses exact supply costs and preserves currency/items',()=>{const s=freeze(fresh()),c=calendar(),p=reviewExploration(s,choice(s,c),c),r=applyExploration(s,p,c);assert.equal(r.ok,true,r.reason);assert.equal(r.save.bones,s.bones);assert.deepEqual(r.save.inventory,s.inventory);assert.equal(r.save.idle.herbs,s.idle.herbs-p.review.details.operation.review.costs.herbs);assert.equal(r.save.idle.stones,s.idle.stones-p.review.details.operation.review.costs.stones);assert.equal(validateDiscovery(r.save).ok,true);});
test('expiry between review and confirmation does not dispatch or spend',()=>{const s=fresh(),c=calendar(E+121*W-1),p=reviewExploration(s,choice(s,c),c),before=structuredClone(s);assert.equal(applyExploration(s,p,calendar(c.now+1)).ok,false);assert.deepEqual(s,before);});
test('a full extraction after expiry pays ordinary cargo and one discovery, once',()=>{const s=dispatch(),done=clear(s),old=done.bones,r=extractOperation(done,done.operations.active.id);assert.equal(r.ok,true,r.reason);assert.equal(r.save.operations.exploration.total,1);assert.equal(r.save.bones,old+done.operations.active.cargo.reduce((n,c)=>n+c.bones,0));assert.equal(extractOperation(r.save,done.operations.active.id).ok,false);assert.equal(reviewExploration(r.save,choice(r.save,calendar()),calendar()).ok,false);});
for(const n of [0,1,2])test('partial extraction '+n+' keeps normal cargo but no evidence',()=>{const s=clear(dispatch(),n),r=extractOperation(s,s.operations.active.id);assert.equal(r.ok,true,r.reason);assert.equal(r.save.operations.exploration.total,0);assert.equal(r.rewards.fossils,n);assert.ok(r.save.operations.exploration.last.every(x=>x===-1));});
test('ordinary operations do not gain an exploration ledger',()=>{const s=fresh();assert.equal(s.operations.exploration,undefined);assert.equal(restore(s,now).operations.exploration,undefined);});
for(const change of [s=>s.operations.active.discovery.step++,s=>s.operations.active.discovery.region=19,s=>s.operations.active.nodes[0].bones++,s=>s.operations.active.snapshot.party[0].level++,s=>s.operations.active.startedAt+=W])test('changed frozen discovery terms are rejected at all settlement gates '+String(change),()=>{const s=dispatch();change(s);assert.equal(validateDiscovery(s).ok,false);assert.equal(startOperationNode(s,s.operations.active.id).ok,false);s.operations.active.nodeStarted=true;assert.equal(resolveOperationNode(s,s.operations.active.id,true,0,s.operations.active.token).ok,false);s.operations.active.nodeStarted=false;assert.equal(extractOperation(s,s.operations.active.id).ok,false);});
for(const compact of [false,true])test('raw/compact restore retains held discovery in current format: '+compact,()=>{const s=dispatch();s.dinos.filter(d=>d.owned).forEach(d=>d.behaviour='bold');const loaded=restore(JSON.parse(JSON.stringify(compact?encodeSave(s):s)),now);assert.equal(loaded.version,SAVE_FORMAT_VERSION);assert.equal(SAVE_FORMAT_VERSION,36);assert.equal(validateDiscovery(loaded).ok,true);assert.deepEqual(loaded.operations,s.operations);});
test('interrupted battle preserves cleared cargo but not full discovery credit',()=>{let s=clear(dispatch(),1);s=startOperationNode(s,s.operations.active.id).save;s=restore(s,now);assert.equal(s.operations.active.status,'interrupted');const r=extractOperation(s,s.operations.active.id);assert.equal(r.ok,true,r.reason);assert.equal(r.rewards.fossils,1);assert.equal(r.save.operations.exploration.total,0);});
for(let hunt=0;hunt<3;hunt++)test('real ordered relic chain '+hunt+' claims once and preserves later wallet accrual',()=>{
 let s=fresh(),slot=120;
 for(const kind of RELIC_HUNTS[hunt].steps){while(discoveryAt(slot,0).kind!==kind)slot++;const c=calendar(E+slot*W+1000);s=dispatch(s,c,{hunt});s=clear(s);const r=extractOperation(s,s.operations.active.id);assert.equal(r.ok,true,r.reason);s=r.save;slot++;}
 assert.equal(s.operations.exploration.steps[hunt],3);const p=reviewExploration(s,{kind:'relic',index:hunt});s.bones+=123;const before=s.bones,r=applyExploration(s,p);assert.equal(r.ok,true,r.reason);assert.equal(r.save.bones,before+RELIC_HUNTS[hunt].reward.bones);assert.equal(applyExploration(r.save,p).ok,false);assert.equal(r.save.operations.exploration.relics,1<<hunt);assert.deepEqual(r.save.inventory,s.inventory);
});
test('wrong clue, unknown action, forged reward and repeated confirm do nothing',()=>{const s=fresh(),c=calendar(),event=discoveryAt(c.slot,0),hunt=RELIC_HUNTS.findIndex(r=>r.steps[0]!==event.kind);assert.equal(reviewExploration(s,choice(s,c,{hunt}),c).ok,false);assert.equal(reviewExploration(s,{kind:'oops'},c).ok,false);const p=reviewExploration(s,choice(s,c),c);p.review.details.operation.review.costs.herbs=-100;assert.equal(applyExploration(s,p,c).ok,false);const r=dispatch(s,c);assert.equal(applyExploration(r,reviewExploration(s,choice(s,c),c),c).ok,false);});
for(const time of [now-1,now+SEASON_DURATION])test('Season Zero enrollment outside window is blocked: '+time,()=>assert.equal(reviewExploration(fresh(),{kind:'enroll'},calendar(time,now)).ok,false));
test('unscheduled season cannot enroll',()=>assert.equal(reviewExploration(fresh(),{kind:'enroll'},calendar()).ok,false));
test('season enrollment is explicit, free and cannot reset an existing record',()=>{const s=fresh(),c=calendar(now,now),p=reviewExploration(s,{kind:'enroll'},c),r=applyExploration(s,p,c);assert.equal(r.ok,true,r.reason);assert.equal(r.save.bones,s.bones);assert.deepEqual(r.save.dinos,s.dinos);assert.equal(reviewExploration(r.save,{kind:'enroll'},c).ok,false);});
test('18 completed events earn all three capped season rewards without core reset',()=>{
 let s=fresh(),c=calendar(now,now);s=applyExploration(s,reviewExploration(s,{kind:'enroll'},c),c).save;
 for(let i=0;i<20;i++){s=dispatch(s,c,{region:i});s=clear(s);s=extractOperation(s,s.operations.active.id).save;}
 assert.equal(s.operations.exploration.season.points,18);assert.equal(s.operations.exploration.total,20);
 for(let i=0;i<3;i++){const p=reviewExploration(s,{kind:'season',index:i}),r=applyExploration(s,p);assert.equal(r.ok,true,r.reason);assert.equal(applyExploration(r.save,p).ok,false);s=r.save;}
 assert.equal(s.operations.exploration.season.claims,7);assert.equal(s.stage,1001);
});
test('dispatch before season end retains eligibility through late extraction',()=>{const c=calendar(now,now);let s=fresh();s=applyExploration(s,reviewExploration(s,{kind:'enroll'},c),c).save;const end=calendar(now+SEASON_DURATION-1,now);s=dispatch(s,end);s=restore(s,now+SEASON_DURATION+100000);s=clear(s);s=extractOperation(s,s.operations.active.id).save;assert.equal(s.operations.exploration.season.points,1);const late=calendar(now+SEASON_DURATION+W,now);s=dispatch(s,late);assert.equal(s.operations.active.discovery.seasonStart,null);});
test('failed clock request and malformed API result do not invent local time',async()=>{await assert.rejects(loadExplorationCalendar({fetcher:async()=>({ok:false})}));await assert.rejects(loadExplorationCalendar({fetcher:async()=>({ok:true,json:async()=>({now})})}));let path;const c=await loadExplorationCalendar({pathname:'/web/',fetcher:async p=>{path=p;return {ok:true,json:async()=>calendar()};}});assert.equal(path,'/web/api/exploration/calendar');assert.deepEqual(c,calendar());});
test('new ledger cannot masquerade as an older-format save',()=>{const s=dispatch();s.version=32;assert.throws(()=>restore(s,now),/format 33/);});
import {heldIdentityCapacityCases} from '../scripts/lib/held-identity-capacity.mjs';
import {validateCloudSave,MAX_SAVE_BYTES} from '../../server/account-core.mjs';
test('bounded maximum discovery records retain all dense held jobs under existing cloud limit',()=>{
 for(const [label,s] of Object.entries(heldIdentityCapacityCases())){const ledger=freshExploration();Object.assign(ledger,{seen:120,last:Array(20).fill(120),total:1000000,steps:[3,3,3],relics:7,season:{start:now-10000,enrolled:now-5000,points:18,claims:7}});s.operations.exploration=ledger;s.operations.seasonRewards=seasonTitleRecord(ledger.season);
  const e=encodeSave(s);assert.ok(Buffer.byteLength(JSON.stringify(e))<=MAX_SAVE_BYTES,label);assert.equal(validateCloudSave(e),null,label);const loaded=restore(e,now);assert.deepEqual(loaded.operations.exploration,ledger);assert.deepEqual(loaded.operations.active,s.operations.active);
 }
});
test('earned season reward survives close-out and restored save without double claim',()=>{
 let s=fresh(),c=calendar(now,now);s=applyExploration(s,reviewExploration(s,{kind:'enroll'},c),c).save;
 for(let region=0;region<3;region++){s=dispatch(s,c,{region});s=clear(s);s=extractOperation(s,s.operations.active.id).save;}
 const late=now+SEASON_DURATION+W;s=restore(encodeSave(s),late);
 assert.equal(s.operations.exploration.season.points,3);
 const preview=reviewExploration(s,{kind:'season',index:0}),claimed=applyExploration(s,preview);
 assert.equal(claimed.ok,true,claimed.reason);
 const reloaded=restore(encodeSave(claimed.save),late+1);
 assert.equal(reloaded.operations.exploration.season.claims,1);
 assert.equal(reviewExploration(reloaded,{kind:'season',index:0}).ok,false);
 assert.equal(reloaded.stage,s.stage);assert.deepEqual(reloaded.dinos,s.dinos);
});
