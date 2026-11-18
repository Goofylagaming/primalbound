import {DISCOVERY_EPOCH,DISCOVERY_WINDOW,SEASON_DURATION,discoverySlot} from './explorationClock.js';
import {readExploration} from './explorationState.js';
import {freshSeasonChallenges,readSeasonChallenges,seasonChallengePeriod} from './seasonChallengeState.js';
import {seasonChallengeView} from './seasonChallengeView.js';

const fail=reason=>({ok:false,reason});
const exactKeys=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));

/** Called only after validateDiscovery succeeds and full extraction settles.
 * `exploration` is the newly settled ledger, `operation` is its canonical frozen
 * operation. This is local-save duplicate protection, not an anti-cheat proof.
 * Frozen dispatch time assigns both buckets, even when extraction happens later. */
export function creditSeasonChallenges(raw,exploration,operation){
 try{
  const e=readExploration(exploration),existing=readSeasonChallenges(raw,e),receipt=operation?.discovery;
  if(!receipt||receipt.seasonStart===null||Number.isInteger(operation.cleared)&&operation.cleared>=0&&operation.cleared<3)
   return {ok:true,ledger:existing,credited:false};
  const season=e.season;
  if(!season||receipt.version!==1||receipt.seasonStart!==season.start||
   !Number.isSafeInteger(operation.startedAt)||operation.startedAt<season.enrolled||operation.startedAt>=season.start+SEASON_DURATION||
   !Number.isInteger(receipt.region)||receipt.region<0||receipt.region>=20||receipt.slot!==discoverySlot(operation.startedAt)||
   e.seen<receipt.slot||e.last[receipt.region]!==receipt.slot||
   operation.cleared!==3||operation.status!=='ready'||!Array.isArray(operation.nodes)||operation.nodes.length!==3||
   !Array.isArray(operation.cargo)||operation.cargo.length!==3)
   return fail('This completed discovery has inconsistent challenge terms. No challenge progress changed.');
  const ledger=existing||freshSeasonChallenges(e),bit=1<<receipt.region;
  let row=ledger.receipts.find(item=>item[0]===receipt.slot);
  if(row&&((row[1]|row[2])&bit))return {ok:true,ledger,credited:false};
  if(!row){row=[receipt.slot,0,0];ledger.receipts.push(row);ledger.receipts.sort((a,b)=>a[0]-b[0]);}
  const slotStart=DISCOVERY_EPOCH+receipt.slot*DISCOVERY_WINDOW;
  const index=seasonChallengePeriod('daily',operation.startedAt)===seasonChallengePeriod('daily',slotStart)?1:2;
  row[index]|=bit;
  return {ok:true,ledger:readSeasonChallenges(ledger,e),credited:true};
 }catch(error){return fail(error.message||'Unable to record season challenge progress.');}
}

export function reviewSeasonChallenge(save,choice){
 try{
  if(!exactKeys(choice,['cadence','period'])||!['daily','weekly'].includes(choice.cadence)||!Number.isSafeInteger(choice.period))
   return fail('Choose a valid season challenge reward.');
  const view=seasonChallengeView(save,null),row=view.rows.find(item=>item.cadence===choice.cadence&&item.period===choice.period);
  if(!row?.ready)return fail('This season challenge is incomplete or already claimed.');
  return {ok:true,review:{choice:{cadence:row.cadence,period:row.period},ledger:view.state,reward:{...row.reward},name:row.name}};
 }catch(error){return fail(error.message||'Unable to review the season challenge.');}
}

/** Re-review saved evidence and claim flags; merge into current resource balances
 * so a held confirmation neither replays a reward nor rewinds later earnings. */
export function applySeasonChallenge(save,planned){
 if(!planned?.ok||!planned.review)return fail('Review this season challenge first.');
 const latest=reviewSeasonChallenge(save,planned.review.choice);
 if(!latest.ok)return latest;
 if(JSON.stringify(latest.review)!==JSON.stringify(planned.review))return fail('Season challenge terms changed. Review the reward again.');
 const {choice,reward,name}=latest.review,ledger=latest.review.ledger;
 for(const [key,amount] of Object.entries(reward)){
  const balance=key==='herbs'?save.idle?.herbs??0:save[key]??0;
  if(!Number.isFinite(balance)||balance<0||balance+amount>Number.MAX_SAFE_INTEGER)
   return fail('Make room in your reward balances. Nothing was claimed.');
 }
 ledger[choice.cadence+'Claims'].push(choice.period);
 ledger[choice.cadence+'Claims'].sort((a,b)=>a-b);
 const next={...save,operations:{...save.operations,seasonChallenges:ledger}};
 for(const [key,amount] of Object.entries(reward)){
  if(key==='herbs')next.idle={...save.idle,herbs:(save.idle?.herbs??0)+amount};
  else next[key]=(save[key]??0)+amount;
 }
 return {ok:true,save:next,reward:{...reward},message:name+' reward claimed once.'};
}
