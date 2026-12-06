import {decodeSave} from '../web/src/saveEncoding.js';
import {getSaveFormatVersion} from '../web/src/saveVersion.js';
import {readExploration} from '../web/src/explorationState.js';
import {DISCOVERY_EPOCH,DISCOVERY_WINDOW,discoverySlot} from '../web/src/explorationCatalog.js';
import {readSeasonChallenges,seasonCatchUpClaimProblem,seasonChallengePeriod} from '../web/src/seasonChallengeState.js';
import {readSeasonRewards} from '../web/src/seasonTitleState.js';

function challengeProgressLost(previous,next){
 if(!previous)return false;
 if(!next)return true;
 const receipts=new Map(next.receipts.map(row=>[row[0],row]));
 return previous.receipts.some(([slot,before,after])=>{
  const row=receipts.get(slot);
  return !row||(row[1]&before)!==before||(row[2]&after)!==after;
 })||previous.dailyClaims.some(period=>!next.dailyClaims.includes(period))||
  previous.weeklyClaims.some(period=>!next.weeklyClaims.includes(period));
}

function seasonTitlesLost(previous,next){
 if(!previous)return false;
 if(!next||previous.start!==next.start)return true;
 return previous.earned.some(id=>!next.earned.includes(id));
}

function challengeEvidenceIsFuture(ledger,now){
 return ledger?.receipts.some(([slot,before,after])=>{
  const startsAt=DISCOVERY_EPOCH+slot*DISCOVERY_WINDOW;
  const midnight=seasonChallengePeriod('daily',startsAt)+86400000;
  return before&&Math.max(startsAt,ledger.enrolled)>now||after&&Math.max(midnight,ledger.enrolled)>now;
 })||false;
}

export function explorationTransitionProblem(previous,next,now=Date.now()){
 try{
  const before=decodeSave(previous),after=decodeSave(next);
  const a=readExploration(before?.operations?.exploration),b=readExploration(after?.operations?.exploration);
  const oldFormat=getSaveFormatVersion(before),newFormat=getSaveFormatVersion(after);
  const oldChallenges=readSeasonChallenges(before?.operations?.seasonChallenges,a,oldFormat),newChallenges=readSeasonChallenges(after?.operations?.seasonChallenges,b,newFormat);
  const oldTitles=readSeasonRewards(before?.operations?.seasonRewards,before?.operations?.exploration),newTitles=readSeasonRewards(after?.operations?.seasonRewards,after?.operations?.exploration);
  const format=getSaveFormatVersion(after);
  if(after?.operations?.seasonChallenges!==undefined&&(format===null||format<34))return 'Season challenges require save format 34. The existing cloud save was not changed.';
  if(after?.operations?.seasonRewards!==undefined&&(format===null||format<35))return 'Season titles require save format 35. The existing cloud save was not changed.';
  const lost=a.seen>b.seen||a.total>b.total||a.last.some((n,i)=>n>b.last[i])||a.steps.some((n,i)=>n>b.steps[i])||(b.relics&a.relics)!==a.relics;
  const season=a.season&&(!b.season||a.season.start!==b.season.start||a.season.enrolled!==b.season.enrolled||a.season.points>b.season.points||(b.season.claims&a.season.claims)!==a.season.claims);
  if(lost||season||b.seen>discoverySlot(now)||b.season?.enrolled>now)return 'This upload would erase or backdate exploration progress. The existing cloud save was not changed.';
  if(challengeProgressLost(oldChallenges,newChallenges)||challengeEvidenceIsFuture(newChallenges,now))return 'This upload would erase, move or backdate season challenge progress. The existing cloud save was not changed.';
  const premature=seasonCatchUpClaimProblem(newChallenges,now);
  if(premature)return premature;
  if((format??-1)>=35&&(b.season?.claims||0)>0&&!newTitles)return 'Season titles are missing from this save. The existing cloud save was not changed.';
  if(seasonTitlesLost(oldTitles,newTitles))return 'This upload would drop or rebind Season Zero titles. The existing cloud save was not changed.';
  return null;
 }catch{return 'Exploration progress could not be verified. The existing cloud save was not changed.';}
}
