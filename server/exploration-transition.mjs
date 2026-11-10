import {decodeSave} from '../web/src/saveEncoding.js';
import {readExploration} from '../web/src/explorationState.js';
import {discoverySlot} from '../web/src/explorationCatalog.js';
export function explorationTransitionProblem(previous,next,now=Date.now()){
 try{
  const a=readExploration(decodeSave(previous)?.operations?.exploration),b=readExploration(decodeSave(next)?.operations?.exploration);
  const lost=a.seen>b.seen||a.total>b.total||a.last.some((n,i)=>n>b.last[i])||a.steps.some((n,i)=>n>b.steps[i])||(b.relics&a.relics)!==a.relics;
  const season=a.season&&(!b.season||a.season.start!==b.season.start||a.season.enrolled!==b.season.enrolled||a.season.points>b.season.points||(b.season.claims&a.season.claims)!==a.season.claims);
  if(lost||season||b.seen>discoverySlot(now)||b.season?.enrolled>now)return 'This upload would erase or backdate exploration progress. The existing cloud save was not changed.';
  return null;
 }catch{return 'Exploration progress could not be verified. The existing cloud save was not changed.';}
}
