import test from 'node:test';
import assert from 'node:assert/strict';
import {freshExploration,readExploration} from '../src/explorationState.js';
import {DISCOVERY_EPOCH as E,DISCOVERY_WINDOW as W,SEASON_DURATION,discoverySlot,explorationCalendar} from '../src/explorationCatalog.js';
import {WEEK_MS,weekStart} from '../src/weeklyContractState.js';
import {SEASON_CHALLENGE_LIMITS,seasonChallengePeriod,freshSeasonChallenges,readSeasonChallenges,seasonCatchUpPlan} from '../src/seasonChallengeState.js';
import {SEASON_CHALLENGE_RULES} from '../src/seasonChallengeCatalog.js';
import {seasonChallengeView} from '../src/seasonChallengeView.js';
import {creditSeasonChallenges,reviewSeasonChallenge,applySeasonChallenge} from '../src/seasonChallengeActions.js';

const DAY=86400000,START=Date.parse('2026-06-07T12:01:00.000Z');
const MONDAY=Date.parse('2026-06-07T14:00:00.000Z'); // Monday 00:00 AEST.
const clone=value=>structuredClone(value);
function fresh(start=START,enrolled=start){
 const exploration=freshExploration();
 exploration.season={start,enrolled,points:0,claims:0};
 exploration.seen=discoverySlot(enrolled);
 return {bones:100,essence:2,shards:4,idle:{herbs:10,stones:20},
  operations:{exploration,seasonChallenges:freshSeasonChallenges(exploration)}};
}
// Fixtures model the canonical settlement seam; full receipt/combat authenticity
// remains covered by exploration/discovery integration tests.
function operation(save,startedAt,region=0){
 return {startedAt,cleared:3,status:'ready',nodes:[{},{},{}],cargo:[{},{},{}],
  discovery:{version:1,slot:discoverySlot(startedAt),region,seasonStart:save.operations.exploration.season.start}};
}
function settled(save,op){
 const e=readExploration(save.operations.exploration);
 e.seen=Math.max(e.seen,op.discovery.slot);e.last[op.discovery.region]=op.discovery.slot;e.total++;
 e.season.points=Math.min(18,e.season.points+1);
 return e;
}
function complete(save,startedAt,region=0){
 const op=operation(save,startedAt,region),exploration=settled(save,op);
 const result=creditSeasonChallenges(save.operations.seasonChallenges,exploration,op);
 assert.equal(result.ok,true,result.reason);assert.equal(result.credited,true);
 return {...save,operations:{...save.operations,exploration,seasonChallenges:result.ledger}};
}
function completeMany(save,startedAt,count=3,firstRegion=0){
 for(let i=0;i<count;i++)save=complete(save,startedAt,firstRegion+i);
 return save;
}
const choice=(cadence,timestamp)=>({cadence,period:seasonChallengePeriod(cadence,timestamp)});

test('challenge periods use fixed AEST midnight and Monday, including the exact boundary',()=>{
 assert.equal(seasonChallengePeriod('daily',MONDAY-1),MONDAY-DAY);
 assert.equal(seasonChallengePeriod('daily',MONDAY),MONDAY);
 assert.equal(seasonChallengePeriod('weekly',MONDAY-1),MONDAY-WEEK_MS);
 assert.equal(seasonChallengePeriod('weekly',MONDAY),MONDAY);
 for(const timestamp of [START,MONDAY,MONDAY+180*DAY])assert.equal(seasonChallengePeriod('weekly',timestamp),weekStart(timestamp));
 for(const bad of [undefined,null,NaN,Infinity,-1,'123',1.5,8000000000000000])
  assert.throws(()=>seasonChallengePeriod('daily',bad),/timestamp/);
 assert.throws(()=>seasonChallengePeriod('monthly',START),/cadence/);
});

test('missing old challenge data does not convert lifetime or W75 season points into rewards',()=>{
 const save=fresh(),e=save.operations.exploration;
 e.total=100;e.season.points=18;delete save.operations.seasonChallenges;
 assert.equal(readSeasonChallenges(undefined,e),null);
 assert.equal(readSeasonChallenges(null,e),null);
 const view=seasonChallengeView(save,explorationCalendar(START+1,START));
 assert.equal(view.current.daily.value,0);assert.equal(view.current.weekly.value,0);
 assert.equal(view.ready,0);assert.equal(view.totalDiscoveries,0);
 assert.equal(reviewSeasonChallenge(save,choice('daily',START)).ok,false);
 assert.equal(freshSeasonChallenges(freshExploration()),null);
});

test('a single six-hour discovery slot is split at AEST day and week rollover',()=>{
 let save=fresh();
 assert.equal(discoverySlot(MONDAY-1),discoverySlot(MONDAY));
 save=complete(save,MONDAY-1,0);save=complete(save,MONDAY,1);
 const [row]=save.operations.seasonChallenges.receipts;
 assert.deepEqual(row,[discoverySlot(MONDAY),1,2]);
 const view=seasonChallengeView(save,explorationCalendar(MONDAY,START));
 assert.equal(view.current.daily.value,1);assert.equal(view.current.weekly.value,1);
 assert.equal(view.history.find(row=>row.cadence==='daily').value,1);
 assert.equal(view.history.find(row=>row.cadence==='weekly').value,1);
 assert.equal(view.totalDiscoveries,2);
});

test('old and new day goals progress independently and completed old goals remain ready',()=>{
 let save=completeMany(fresh(),MONDAY-1,3);
 save=completeMany(save,MONDAY,3,3);
 const view=seasonChallengeView(save,explorationCalendar(MONDAY+100,START));
 assert.equal(view.current.daily.value,3);assert.equal(view.current.daily.ready,true);
 assert.equal(view.history.find(row=>row.cadence==='daily').ready,true);
 assert.equal(view.current.weekly.value,3);assert.equal(view.ready,2);
 assert.equal(save.operations.exploration.season.points,6);
});

test('only full eligible extractions earn evidence; ordinary, partial and nonseason operations earn none',()=>{
 const save=fresh(),original=clone(save),e=save.operations.exploration;
 for(const cleared of [0,1,2]){
  const op={...operation(save,START),cleared,status:'active',cargo:Array.from({length:cleared},()=>({}))};
  const result=creditSeasonChallenges(save.operations.seasonChallenges,e,op);
  assert.equal(result.ok,true);assert.equal(result.credited,false);
 }
 assert.equal(creditSeasonChallenges(undefined,e,{cleared:3}).credited,false);
 const op=operation(save,START);op.discovery.seasonStart=null;
 assert.equal(creditSeasonChallenges(undefined,e,op).credited,false);
 assert.deepEqual(save,original);
});

test('enrollment is inclusive and season end exclusive, independent of completion time',()=>{
 const enrolled=START+1000,save=fresh(START,enrolled),end=START+SEASON_DURATION;
 for(const timestamp of [enrolled,end-1]){
  const op=operation(save,timestamp),result=creditSeasonChallenges(undefined,settled(save,op),op);
  assert.equal(result.ok,true,result.reason);assert.equal(result.credited,true);
 }
 for(const timestamp of [enrolled-1,end]){
  const op=operation(save,timestamp),result=creditSeasonChallenges(undefined,settled(save,op),op);
  assert.equal(result.ok,false);
 }
});

test('late eligible completion credits its original day and week and stays claimable after close',()=>{
 const end=START+SEASON_DURATION;
 const save=completeMany(fresh(),end-1,12),points=save.operations.exploration.season.points;
 const view=seasonChallengeView(save,explorationCalendar(end+8*DAY,START));
 assert.equal(view.status,'closed');assert.deepEqual(view.current,{daily:null,weekly:null});
 assert.equal(view.rows.filter(row=>row.ready).length,2);
 assert.equal(view.catchUp.daily.offers.filter(offer=>offer.ready).length,3);
 assert.equal(view.catchUp.weekly.offers.filter(offer=>offer.ready).length,0);
 assert.equal(view.ready,5);assert.equal(view.totalDiscoveries,12);
 const daily=reviewSeasonChallenge(save,choice('daily',end-1));
 const claimed=applySeasonChallenge(save,daily);
 assert.equal(claimed.ok,true,claimed.reason);assert.equal(claimed.save.bones,400);
 assert.equal(claimed.save.idle.herbs,13);assert.equal(claimed.save.operations.exploration.season.points,points);
 assert.equal(applySeasonChallenge(claimed.save,daily).ok,false);
 const weekly=applySeasonChallenge(claimed.save,reviewSeasonChallenge(claimed.save,choice('weekly',end-1)));
 assert.equal(weekly.ok,true);assert.equal(weekly.save.bones,1600);
 assert.equal(weekly.save.essence,5);assert.equal(weekly.save.shards,6);
 const offline=seasonChallengeView(weekly.save,null);
 assert.equal(offline.rows.filter(row=>row.ready).length,0);
 assert.equal(offline.catchUp.daily.offers.filter(offer=>offer.ready).length,3);
 assert.equal(offline.ready,3);
 assert.equal(offline.claimed,2);
});

test('an already credited region/slot never earns twice, including after reload or altered day bucket',()=>{
 const first=fresh(),op=operation(first,MONDAY-1),e=settled(first,op);
 const a=creditSeasonChallenges(undefined,e,op);assert.equal(a.credited,true);
 const restored=readSeasonChallenges(clone(a.ledger),e),original=clone(restored);
 for(const replay of [op,{...op,startedAt:MONDAY}]){
  const result=creditSeasonChallenges(restored,e,replay);
  assert.equal(result.ok,true);assert.equal(result.credited,false);assert.deepEqual(result.ledger,original);
 }
 assert.deepEqual(restored,original);
});

test('different regions and later slots remain eligible without changing W75 points',()=>{
 let save=completeMany(fresh(),START,20);
 assert.equal(save.operations.exploration.season.points,18);
 save=complete(save,START+W,0);
 assert.equal(save.operations.exploration.season.points,18);
 assert.equal(seasonChallengeView(save,null).totalDiscoveries,21);
 assert.equal(save.operations.seasonChallenges.receipts.length,2);
});

test('invalid frozen timestamps, versions, regions and unsettled ledgers fail without mutation',()=>{
 const save=fresh(),op=operation(save,START),e=settled(save,op),original=clone(save);
 const edits=[
  x=>{x.startedAt=NaN;},x=>{x.startedAt='1780833660000';},x=>{x.startedAt+=W;},
  x=>{x.discovery.version=2;},x=>{x.discovery.region=20;},x=>{x.discovery.slot=-1;},
  x=>{x.discovery.seasonStart++;},x=>{x.status='active';},x=>{x.cleared=4;},
  x=>{x.nodes=[];},x=>{x.cargo=[];}
 ];
 for(const edit of edits){const bad=clone(op);edit(bad);assert.equal(creditSeasonChallenges(undefined,e,bad).ok,false);}
 assert.equal(creditSeasonChallenges(undefined,save.operations.exploration,op).ok,false);
 assert.deepEqual(save,original);
});

test('strict ledger validation rejects extra fields, wrong enrollment, replay rows and invalid claims',()=>{
 const save=completeMany(fresh(),START,3),raw=save.operations.seasonChallenges,e=save.operations.exploration;
 const edits=[
  x=>{x.version=2;},x=>{x.extra=1;},x=>{x.start++;},x=>{x.enrolled++;},
  x=>{x.receipts.push([...x.receipts[0]]);},x=>{x.receipts[0].push(0);},
  x=>{x.receipts[0][2]=x.receipts[0][1];},x=>{x.receipts[0][1]=1<<20;},
  x=>{x.receipts[0][1]=-1;},x=>{x.receipts[0][1]=0;},
  x=>{x.dailyClaims=[seasonChallengePeriod('daily',START)+1];},
  x=>{x.weeklyClaims=[seasonChallengePeriod('weekly',START)];},
  x=>{x.dailyClaims=[seasonChallengePeriod('daily',START),seasonChallengePeriod('daily',START)];},
  x=>{x.dailyClaims=[seasonChallengePeriod('daily',START)+DAY];},
  x=>{x.receipts=Array.from({length:114},()=>[0,1,0]);}
 ];
 for(const edit of edits){const value=clone(raw);edit(value);assert.throws(()=>readSeasonChallenges(value,e),/season challenge/);}
 assert.throws(()=>readSeasonChallenges(raw,{...e,total:2}),/exploration|season challenge/);
 assert.throws(()=>readSeasonChallenges(raw,{...e,last:Array(20).fill(-1)}),/season challenge/);
 assert.throws(()=>readSeasonChallenges(raw,{...e,season:null}),/season challenge/);
 assert.equal(creditSeasonChallenges({...raw,extra:1},e,operation(save,START,4)).ok,false);
});

test('masks cannot claim the nonexistent side of a slot or time before enrollment/after season close',()=>{
 const six=Date.parse('2026-06-08T06:00:00.000Z');
 const save=complete(fresh(),six),e=save.operations.exploration;
 const invalid=clone(save.operations.seasonChallenges);invalid.receipts[0][2]=invalid.receipts[0][1];invalid.receipts[0][1]=0;
 assert.throws(()=>readSeasonChallenges(invalid,e),/season challenge/);
 const lateEnroll=complete(fresh(START,MONDAY+1),MONDAY+1);
 const before=clone(lateEnroll.operations.seasonChallenges);before.receipts[0][1]=before.receipts[0][2];before.receipts[0][2]=0;
 assert.throws(()=>readSeasonChallenges(before,lateEnroll.operations.exploration),/season challenge/);
 const end=START+SEASON_DURATION,closed=complete(fresh(),end-1);
 const after=clone(closed.operations.seasonChallenges);after.receipts[0][2]=after.receipts[0][1];after.receipts[0][1]=0;
 assert.throws(()=>readSeasonChallenges(after,closed.operations.exploration),/season challenge/);
});

test('claim re-review rejects edited rewards, unknown choices and stale progress without overwriting savings',()=>{
 const save=completeMany(fresh(),START),planned=reviewSeasonChallenge(save,choice('daily',START));
 assert.equal(planned.ok,true);
 for(const change of [x=>{x.review.reward.bones++;},x=>{x.review.ledger.receipts[0][1]|=8;},x=>{x.review.name='Forged';}]){
  const bad=clone(planned);change(bad);assert.equal(applySeasonChallenge(save,bad).ok,false);
 }
 for(const invalid of [{cadence:'monthly',period:START},{...choice('daily',START),reward:{bones:9000}},choice('daily',START+DAY)])
  assert.equal(reviewSeasonChallenge(save,invalid).ok,false);
 const changed=complete(save,START,3),original=clone(changed);
 assert.equal(applySeasonChallenge(changed,planned).ok,false);assert.deepEqual(changed,original);
});

test('claim confirmation merges into current balances and cannot be replayed after serialization',()=>{
 const save=completeMany(fresh(),START),planned=reviewSeasonChallenge(save,choice('daily',START));
 const later={...save,bones:5000,idle:{...save.idle,herbs:50,stones:75}},original=clone(later);
 const result=applySeasonChallenge(later,planned);
 assert.equal(result.ok,true,result.reason);assert.equal(result.save.bones,5300);
 assert.equal(result.save.idle.herbs,53);assert.equal(result.save.idle.stones,75);
 assert.equal(result.save.herbs,undefined);assert.deepEqual(later,original);
 const restored=JSON.parse(JSON.stringify(result.save));
 assert.equal(applySeasonChallenge(restored,planned).ok,false);
 assert.equal(reviewSeasonChallenge(restored,choice('daily',START)).ok,false);
 assert.deepEqual(readSeasonChallenges(restored.operations.seasonChallenges,restored.operations.exploration),result.save.operations.seasonChallenges);
});

test('a failing currency validation leaves all resources and the reward claim untouched',()=>{
 const save=completeMany(fresh(),START),planned=reviewSeasonChallenge(save,choice('daily',START));
 for(const corrupt of [
  {...save,bones:Number.MAX_SAFE_INTEGER},
  {...save,idle:{...save.idle,herbs:Number.MAX_SAFE_INTEGER}},
  {...save,bones:Infinity},{...save,idle:{...save.idle,herbs:-1}}
 ]){
  const original=clone(corrupt),result=applySeasonChallenge(corrupt,planned);
  assert.equal(result.ok,false);assert.deepEqual(corrupt,original);
  assert.equal(corrupt.operations.seasonChallenges.dailyClaims.length,0);
 }
});

test('current cards require the matching server calendar; earned history survives offline and stale clocks',()=>{
 const save=completeMany(fresh(),MONDAY,3);
 for(const calendar of [null,undefined,{now:MONDAY},explorationCalendar(START-W,START)]){
  const view=seasonChallengeView(save,calendar);
  assert.equal(view.status,'unavailable');assert.deepEqual(view.current,{daily:null,weekly:null});assert.equal(view.ready,1);
 }
 const mismatch=seasonChallengeView(save,explorationCalendar(MONDAY,START+1));
 assert.equal(mismatch.status,'unavailable');assert.equal(mismatch.calendarMismatch,true);assert.equal(mismatch.ready,1);
 const plain={operations:{exploration:freshExploration()}};
 assert.equal(seasonChallengeView(plain,explorationCalendar(START,null)).status,'unscheduled');
 assert.equal(seasonChallengeView(plain,explorationCalendar(START-1,START)).status,'scheduled');
 assert.equal(seasonChallengeView(plain,explorationCalendar(START,START)).status,'not-enrolled');
 assert.equal(seasonChallengeView(save,explorationCalendar(MONDAY,START)).status,'active');
});

test('retained daily claims can be taken out of date order and remain strictly sorted',()=>{
 let save=completeMany(fresh(),MONDAY-1,3);save=completeMany(save,MONDAY,3,3);
 const newer=applySeasonChallenge(save,reviewSeasonChallenge(save,choice('daily',MONDAY)));
 assert.equal(newer.ok,true);
 const older=applySeasonChallenge(newer.save,reviewSeasonChallenge(newer.save,choice('daily',MONDAY-1)));
 assert.equal(older.ok,true);
 assert.deepEqual(older.save.operations.seasonChallenges.dailyClaims,[MONDAY-DAY,MONDAY]);
 assert.doesNotThrow(()=>readSeasonChallenges(older.save.operations.seasonChallenges,older.save.operations.exploration));
});

test('returned state/view data does not mutate the original ledger or reward catalog',()=>{
 const save=completeMany(fresh(),START),original=clone(save);
 const read=readSeasonChallenges(save.operations.seasonChallenges,save.operations.exploration);
 read.receipts[0][1]=0;read.dailyClaims.push(0);
 const view=seasonChallengeView(save,explorationCalendar(START,START));
 view.current.daily.reward.bones=9999;
 assert.deepEqual(save,original);assert.equal(SEASON_CHALLENGE_RULES[0].reward.bones,300);
 assert.equal(Object.isFrozen(SEASON_CHALLENGE_RULES[0].reward),true);
});

test('arbitrarily aligned 28-day season fits 113 receipt rows, 29 AEST days and 5 weeks',()=>{
 const start=MONDAY+60000,save=fresh(start),e=save.operations.exploration,raw=save.operations.seasonChallenges,end=start+SEASON_DURATION;
 const first=discoverySlot(start),last=discoverySlot(end-1),all=(1<<20)-1,half=(1<<10)-1;
 assert.equal(last-first+1,113);
 for(let slot=first;slot<=last;slot++){
  const from=E+slot*W,to=from+W,split=Math.min(to,seasonChallengePeriod('daily',from)+DAY);
  const canBefore=Math.max(from,start)<Math.min(split,end),canAfter=Math.max(split,start)<Math.min(to,end);
  const before=canBefore?(canAfter?half:all):0,after=canAfter?(canBefore?all^half:all):0;
  raw.receipts.push([slot,before,after]);e.seen=slot;e.total+=20;
  for(let region=0;region<20;region++)e.last[region]=slot;
 }
 assert.equal(raw.receipts.length,SEASON_CHALLENGE_LIMITS.slots);
 assert.doesNotThrow(()=>readSeasonChallenges(raw,e));
 const view=seasonChallengeView(save,explorationCalendar(end,start));
 assert.equal(view.rows.filter(row=>row.cadence==='daily').length,SEASON_CHALLENGE_LIMITS.dailyPeriods);
 assert.equal(view.rows.filter(row=>row.cadence==='weekly').length,SEASON_CHALLENGE_LIMITS.weeklyPeriods);
 assert.equal(view.totalDiscoveries,2260);
 assert.ok(JSON.stringify(raw).length<4000,'bounded masks keep the full season ledger small');
});

function catchUpAt(save,now){return seasonChallengeView(save,explorationCalendar(now,save.operations.exploration.season.start)).catchUp;}

test('catch-up recovers the oldest missed day from surplus only and never counts a receipt twice',()=>{
 const day=seasonChallengePeriod('daily',START),monday=day+DAY;
 for(const [count,surplus,ready] of [[3,0,false],[5,2,false],[6,3,true]]){
  const save=completeMany(fresh(),START,count),plan=catchUpAt(save,monday+DAY);
  assert.equal(plan.daily.surplus,surplus);
  assert.equal(plan.daily.offers[0].period,monday);
  assert.equal(plan.daily.offers[0].ready,ready);
  assert.equal(plan.daily.offers.some(offer=>offer.period===day),false);
  assert.equal(plan.weekly.surplus,0);
 }
 const save=completeMany(fresh(),START,6),shown=seasonChallengeView(save,explorationCalendar(monday+DAY,START));
 assert.equal(shown.rows.some(row=>row.cadence==='daily'&&row.period===monday),false);
 assert.equal(shown.catchUp.daily.offers.find(offer=>offer.period===monday).ready,true);
 assert.equal(shown.ready,shown.rows.filter(row=>row.ready).length+1);
 const both=catchUpAt(save,monday+2*DAY);
 assert.deepEqual(both.daily.offers.slice(0,2).map(offer=>[offer.period,offer.ready,offer.shortfall]),[[monday,true,0],[monday+DAY,false,3]]);
 const older=reviewSeasonChallenge(save,{cadence:'daily',period:monday,observedAt:monday+2*DAY});
 assert.equal(older.ok,true,older.reason);
 assert.equal(reviewSeasonChallenge(save,{cadence:'daily',period:monday+DAY,observedAt:monday+2*DAY}).ok,false);
 const wide=completeMany(fresh(),START,9),widePlan=catchUpAt(wide,monday+2*DAY);
 assert.equal(widePlan.daily.surplus,6);
 assert.deepEqual(widePlan.daily.offers.slice(0,2).map(offer=>offer.ready),[true,true]);
 const second=reviewSeasonChallenge(wide,{cadence:'daily',period:monday+DAY,observedAt:monday+2*DAY});
 assert.equal(second.ok,true,second.reason);
 const claimed=applySeasonChallenge(wide,second);
 assert.equal(claimed.ok,true,claimed.reason);assert.equal(claimed.save.bones,400);assert.equal(claimed.save.idle.herbs,13);
 assert.deepEqual(claimed.save.operations.seasonChallenges.dailyClaims,[monday+DAY]);
 assert.equal(applySeasonChallenge(claimed.save,second).ok,false);
 assert.equal(applySeasonChallenge(complete(wide,START,9),second).ok,false);
 assert.equal(reviewSeasonChallenge(save,{cadence:'daily',period:monday}).ok,false);
});

test('catch-up starts at enrolment, ignores pre-enrolment days and lifetime totals, and keeps the season cap',()=>{
 const enrolled=MONDAY+DAY,save=completeMany(fresh(START,enrolled),enrolled,6);
 const plan=catchUpAt(save,enrolled+2*DAY);
 assert.deepEqual(plan.daily.offers.map(offer=>offer.period),[enrolled+DAY]);
 assert.equal(plan.daily.offers[0].ready,true);
 assert.equal(plan.daily.remaining,plan.daily.eligible.length);
 assert.ok(plan.daily.remaining<SEASON_CHALLENGE_LIMITS.dailyPeriods);
 assert.equal(plan.daily.limit,29);assert.equal(plan.weekly.limit,5);
 const untouched=fresh();untouched.operations.exploration.total=100;untouched.operations.exploration.season.points=18;
 delete untouched.operations.seasonChallenges;
 const missed=seasonChallengeView(untouched,explorationCalendar(MONDAY,START));
 assert.equal(missed.totalDiscoveries,0);assert.equal(missed.catchUp.daily.surplus,0);
 assert.equal(missed.catchUp.daily.offers.every(offer=>offer.value===0&&offer.ready===false),true);
 assert.equal(reviewSeasonChallenge(untouched,{cadence:'daily',period:seasonChallengePeriod('daily',START),observedAt:MONDAY}).ok,false);
 const raw=clone(save.operations.seasonChallenges),e=save.operations.exploration;
 raw.dailyClaims=Array.from({length:30},(_,index)=>enrolled+index*DAY);
 assert.throws(()=>readSeasonChallenges(raw,e,37),/season challenge/);
 const covered=clone(save.operations.seasonChallenges);
 covered.dailyClaims=[enrolled+DAY];
 assert.throws(()=>readSeasonChallenges(covered,e,36),/season challenge/);
 assert.doesNotThrow(()=>readSeasonChallenges(covered,e,37));
 const doubled=clone(covered);doubled.dailyClaims=[enrolled+DAY,enrolled+2*DAY];
 assert.throws(()=>readSeasonChallenges(doubled,e,37),/season challenge/);
});

test('in-window extraction after close can feed catch-up and a new dispatch cannot',()=>{
 const end=START+SEASON_DURATION;
 let save=completeMany(fresh(),START,5);
 assert.equal(catchUpAt(save,end).daily.surplus,2);assert.equal(catchUpAt(save,end).daily.offers[0].ready,false);
 save=complete(save,START,5);
 const view=seasonChallengeView(save,explorationCalendar(end,START));
 assert.equal(view.status,'closed');assert.equal(view.catchUp.daily.surplus,3);assert.equal(view.catchUp.daily.offers[0].ready,true);
 const period=view.catchUp.daily.offers[0].period,review=reviewSeasonChallenge(save,{cadence:'daily',period,observedAt:end});
 const claimed=applySeasonChallenge(save,review);
 assert.equal(claimed.ok,true,claimed.reason);assert.equal(claimed.save.operations.exploration.season.points,save.operations.exploration.season.points);
 assert.equal(creditSeasonChallenges(save.operations.seasonChallenges,save.operations.exploration,operation(save,end,6)).ok,false);
 assert.equal(seasonCatchUpPlan(claimed.save.operations.seasonChallenges,{mode:'evidence'}).daily.offers.some(offer=>offer.period===period&&offer.claimed),true);
});

test('format 37 derives catch-up without stored fields and format 36 still rejects it',()=>{
 const save=completeMany(fresh(),START,6),day=seasonChallengePeriod('daily',START)+DAY;
 const ledger=clone(save.operations.seasonChallenges);ledger.dailyClaims=[day];
 assert.deepEqual(Object.keys(ledger).sort(),['dailyClaims','enrolled','receipts','start','version','weeklyClaims']);
 assert.equal(ledger.version,1);
 assert.throws(()=>readSeasonChallenges(ledger,save.operations.exploration,36),/season challenge/);
 const accepted=readSeasonChallenges(ledger,save.operations.exploration,37);
 assert.deepEqual(accepted.dailyClaims,[day]);
 assert.equal(accepted.version,1);
});
