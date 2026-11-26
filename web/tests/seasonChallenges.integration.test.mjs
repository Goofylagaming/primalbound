import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {encodeSave} from '../src/saveEncoding.js';
import {inspectSaveImport} from '../src/saveTransfer.js';
import {normalizeOperations} from '../src/operationState.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {explorationCalendar,SEASON_DURATION,DISCOVERY_EPOCH,DISCOVERY_WINDOW,discoverySlot} from '../src/explorationCatalog.js';
import {seasonChallengePeriod,readSeasonChallenges} from '../src/seasonChallengeState.js';
import {seasonChallengeView} from '../src/seasonChallengeView.js';
import {freshExploration} from '../src/explorationState.js';
import {seasonTitleRecord} from '../src/seasonTitleState.js';
import {reviewExploration,applyExploration} from '../src/explorationActions.js';
import {extractOperation} from '../src/expeditionOperations.js';
import {validateCloudSave,MAX_SAVE_BYTES} from '../../server/account-core.mjs';
import {heldIdentityCapacityCases} from '../scripts/lib/held-identity-capacity.mjs';
import {SEASON_START as START,AEST_MONDAY as MONDAY,expeditionSave,enroll,dispatch,clearNodes,extract,complete,completed} from './helpers/season-challenge-fixtures.mjs';

const choice=(cadence,time=START)=>({kind:'challenge',cadence,period:seasonChallengePeriod(cadence,time)});

test('fresh and format-33 saves migrate without converting old totals into challenges',()=>{
 const fresh=newSave(START);assert.equal(fresh.version,SAVE_FORMAT_VERSION);assert.equal(fresh.operations.seasonChallenges,undefined);
 const old=completed();old.version=33;delete old.operations.seasonChallenges;
 const before=structuredClone(old),loaded=restore(encodeSave(old),START);
 assert.equal(loaded.version,SAVE_FORMAT_VERSION);assert.deepEqual(loaded.operations,old.operations);
 assert.deepEqual(loaded.dinos,restore(before,START).dinos);assert.equal(loaded.bones,old.bones);
 const view=seasonChallengeView(loaded,explorationCalendar(START,START));
 assert.equal(view.totalDiscoveries,0);assert.equal(view.ready,0);assert.equal(view.current.daily.value,0);
 assert.equal(reviewExploration(loaded,choice('daily')).ok,false);assert.deepEqual(old,before);
});

for(const compact of [false,true])test('format-33 held receipt earns challenges only on eligible full extraction after upgrade: '+compact,()=>{
 let old=clearNodes(dispatch(enroll(),START,0));old.version=33;
 old.dinos.filter(d=>d.owned).forEach(d=>d.behaviour='bold');
 const held=structuredClone(old.operations.active),late=START+SEASON_DURATION+86400000;
 const loaded=restore(compact?encodeSave(old):old,late);
 assert.deepEqual(loaded.operations.active,held);assert.equal(loaded.operations.seasonChallenges,undefined);
 const next=extract(loaded),view=seasonChallengeView(next,explorationCalendar(late,START));
 assert.equal(view.totalDiscoveries,1);assert.equal(view.history.find(r=>r.cadence==='daily').period,seasonChallengePeriod('daily',START));
 assert.equal(next.operations.exploration.season.points,1);
 assert.equal(extractOperation(next,held.id).ok,false);
});

test('canonical extraction credits both goals once; shared review merges later earnings and preserves season milestones',()=>{
 let save=completed();const original=structuredClone(save.operations.exploration);
 for(const [cadence,reward] of [['daily',{bones:300,herbs:3}],['weekly',{bones:1200,essence:3,shards:2}]]){
  const snapshot=structuredClone(save);
  const planned=reviewExploration(save,choice(cadence));assert.equal(planned.ok,true,planned.reason);
  assert.deepEqual(save,snapshot);
  save={...save,bones:save.bones+79,idle:{...save.idle,herbs:save.idle.herbs+5}};
  const before=structuredClone(save),result=applyExploration(save,planned);
  assert.equal(result.ok,true,result.reason);assert.equal(result.save.bones,before.bones+reward.bones);
  assert.equal(result.save.idle.herbs,before.idle.herbs+(reward.herbs||0));
  assert.equal(result.save.essence,before.essence+(reward.essence||0));
  assert.equal(result.save.shards,before.shards+(reward.shards||0));
  assert.deepEqual(result.save.inventory,before.inventory);assert.deepEqual(result.save.dinos,before.dinos);
  assert.equal(applyExploration(result.save,planned).ok,false);assert.deepEqual(save,before);
  save=restore(encodeSave(result.save),START+SEASON_DURATION+1);
  assert.equal(reviewExploration(save,choice(cadence)).ok,false);
 }
 assert.deepEqual(save.operations.exploration,original);
 assert.equal(seasonChallengeView(save,null).claimed,2);
 assert.deepEqual(normalizeOperations(save.operations).seasonChallenges,save.operations.seasonChallenges);
 assert.equal(validateCloudSave(encodeSave(save)),null);
});

test('held extraction crossing Monday midnight remains in the dispatch day and week',()=>{
 let save=enroll();for(let i=0;i<2;i++)save=complete(save,MONDAY-1,i);
 save=clearNodes(dispatch(save,MONDAY-1,2));save=restore(encodeSave(save),MONDAY+1);save=extract(save);
 const view=seasonChallengeView(save,explorationCalendar(MONDAY+1,START));
 assert.equal(view.current.daily.value,0);assert.equal(view.current.weekly.value,0);
 assert.equal(view.history.find(r=>r.cadence==='daily').ready,true);
 assert.equal(applyExploration(save,reviewExploration(save,choice('daily',MONDAY-1))).ok,true);
});

for(const count of [0,1,2])test('partial extraction retains ordinary cargo but never advances challenges: '+count,()=>{
 let save=completed(3);const ledger=structuredClone(save.operations.seasonChallenges);
 save=clearNodes(dispatch(save,START,4),count);const bones=save.bones,cargo=save.operations.active.cargo.reduce((n,r)=>n+r.bones,0);
 const next=extract(save);assert.deepEqual(next.operations.seasonChallenges,ledger);assert.equal(next.bones,bones+cargo);
});

test('nonseason discoveries and pre-enrollment completed discoveries never backfill rewards',()=>{
 let save=expeditionSave();for(let i=0;i<3;i++)save=complete(save,START,i);
 assert.equal(save.operations.seasonChallenges,undefined);save=enroll(save,START+1);
 assert.equal(seasonChallengeView(save,null).totalDiscoveries,0);
 for(let i=3;i<6;i++)save=complete(save,START+1,i);
 assert.equal(seasonChallengeView(save,null).totalDiscoveries,3);
 assert.equal(save.operations.exploration.total,6);
});

test('stale or edited shared reviews and a newly held expedition cannot consume a challenge reward',()=>{
 const save=completed(3),review=reviewExploration(save,choice('daily'));
 const forged=structuredClone(review);forged.review.details.reward.bones++;
 assert.equal(applyExploration(save,forged).ok,false);
 const progressed=complete(save,START,4);assert.equal(applyExploration(progressed,review).ok,false);
 const held=dispatch(save,START,5);assert.equal(applyExploration(held,review).ok,false);
 assert.equal(held.operations.seasonChallenges.dailyClaims.length,0);
});

test('invalid challenge data fails restore and extraction without spending or losing held cargo',()=>{
 const held=clearNodes(dispatch(completed(3),START,4));held.operations.seasonChallenges.receipts[0][1]|=1<<21;
 const before=JSON.stringify(held);
 assert.throws(()=>restore(held,START),/season challenge record/);
 assert.equal(extractOperation(held,held.operations.active.id).ok,false);
 assert.equal(JSON.stringify(held),before);
 for(const raw of [null,completed(3).operations.seasonChallenges]){
  const old=completed(3);old.version=33;old.operations.seasonChallenges=raw;
  assert.throws(()=>restore(old,START),/format 34/);assert.ok(validateCloudSave(old));
 }
});

test('a missing version remains legacy and cannot disguise newer exploration or challenge records',()=>{
 const legacy=expeditionSave();delete legacy.version;
 assert.equal(restore(legacy,START).version,SAVE_FORMAT_VERSION);
 const withChallenges=completed(3);delete withChallenges.version;
 assert.throws(()=>restore(withChallenges,START),/format 33|format 34/);
 assert.throws(()=>inspectSaveImport(withChallenges),/format 33|format 34/);
 const isolated=completed(3);isolated.version=33;
 assert.throws(()=>restore(isolated,START),/format 34/);
});

test('maximum challenge history fits existing dense held-job saves under the unchanged cloud limit',()=>{
 const end=START+SEASON_DURATION,first=discoverySlot(START),last=discoverySlot(end-1),all=(1<<20)-1;
 const exploration={...freshExploration(),seen:last,last:Array(20).fill(last),total:(last-first+1)*20,
  season:{start:START,enrolled:START,points:18,claims:7}};
 const challenges={version:1,start:START,enrolled:START,receipts:[],dailyClaims:[],weeklyClaims:[]};
 for(let slot=first;slot<=last;slot++){
  const slotStart=DISCOVERY_EPOCH+slot*DISCOVERY_WINDOW,time=Math.max(slotStart,START);
  const after=seasonChallengePeriod('daily',time)!==seasonChallengePeriod('daily',slotStart);
  challenges.receipts.push([slot,after?0:all,after?all:0]);
 }
 const view=seasonChallengeView({operations:{exploration,seasonChallenges:challenges}},null);
 for(const cadence of ['daily','weekly'])challenges[cadence+'Claims']=view.rows.filter(r=>r.cadence===cadence&&r.ready).map(r=>r.period).sort((a,b)=>a-b);
 readSeasonChallenges(challenges,exploration);
 for(const [label,save] of Object.entries(heldIdentityCapacityCases())){
  save.operations={...save.operations,exploration:structuredClone(exploration),seasonChallenges:structuredClone(challenges),seasonRewards:seasonTitleRecord(exploration.season)};
  const encoded=encodeSave(save);assert.ok(Buffer.byteLength(JSON.stringify(encoded))<=MAX_SAVE_BYTES,label);
  assert.equal(validateCloudSave(encoded),null,label);
  const restored=restore(encoded,end+1);assert.equal(restored.version,SAVE_FORMAT_VERSION);assert.deepEqual(restored.operations.seasonChallenges,challenges,label);
  assert.deepEqual(restored.operations.active,save.operations.active,label);
 }
});

test('format 36 challenge saves upgrade in place and a catch-up claim is not readable as format 36',()=>{
 const current=completed(6),legacy=structuredClone(current);legacy.version=36;
 const before=JSON.stringify(legacy),loaded=restore(structuredClone(legacy),START);
 assert.equal(JSON.stringify(legacy),before);
 assert.equal(loaded.version,SAVE_FORMAT_VERSION);assert.equal(SAVE_FORMAT_VERSION,37);
 assert.equal(loaded.bones,legacy.bones);assert.equal(loaded.idle.herbs,legacy.idle.herbs);
 assert.deepEqual(loaded.operations.seasonChallenges,legacy.operations.seasonChallenges);
 assert.deepEqual(Object.keys(loaded.operations.seasonChallenges).sort(),['dailyClaims','enrolled','receipts','start','version','weeklyClaims']);
 const caught=structuredClone(legacy);
 caught.operations.seasonChallenges.dailyClaims=[seasonChallengePeriod('daily',START)+86400000];
 const frozen=JSON.stringify(caught);
 assert.throws(()=>restore(caught,START),/season challenge/);
 assert.equal(JSON.stringify(caught),frozen);
 caught.version=37;
 assert.equal(restore(structuredClone(caught),START).operations.seasonChallenges.dailyClaims.length,1);
});
