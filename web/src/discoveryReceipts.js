import {readExploration} from './explorationState.js';
import {creditSeasonChallenges} from './seasonChallengeActions.js';
import {discoveryAt,RELIC_HUNTS,SEASON_DURATION} from './explorationCatalog.js';
export const stable=value=>Array.isArray(value)?value.map(stable):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>[k,stable(value[k])])):value;
export const same=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
function signature(op,terms){
 const text=JSON.stringify(stable({terms,id:op.id,token:op.token,startedAt:op.startedAt,type:op.typeId,region:op.biomeId,modifier:op.modifierId,supply:op.supply,crew:op.crew,snapshot:op.snapshot,nodes:op.nodes.map(n=>({encounter:n.encounter,bones:n.bones,fossil:n.fossil}))}));
 let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0).toString(36);
}
export const sealDiscovery=(op,terms)=>({...terms,signature:signature(op,terms)});
export function validateDiscovery(save){
 const op=save?.operations?.active;if(!op?.discovery)return {ok:true};
 const fail={ok:false,reason:'This discovery has inconsistent saved terms. Its cargo remains held.'};
 try{
  const {signature:held,...t}=op.discovery,ledger=readExploration(save.operations.exploration),event=discoveryAt(t.slot,t.region);
  if(Object.keys(t).sort().join()!=='hunt,region,seasonStart,slot,step,version'||t.version!==1||!event||!Number.isInteger(t.hunt)||t.hunt< -1||t.hunt>2||!Number.isInteger(t.step)||t.step<0||t.step>2)return fail;
  if(op.typeId!==event.typeId||op.modifierId!==event.modifierId||op.biomeId!==event.biomeId||!Number.isSafeInteger(op.startedAt)||op.startedAt<event.startsAt||op.startedAt>=event.endsAt||ledger.seen<t.slot||ledger.last[t.region]>=t.slot)return fail;
  if(t.hunt===-1?t.step!==0:ledger.steps[t.hunt]!==t.step||RELIC_HUNTS[t.hunt].steps[t.step]!==event.kind)return fail;
  if(t.seasonStart!==null&&(!ledger.season||ledger.season.start!==t.seasonStart||op.startedAt<ledger.season.enrolled||op.startedAt>=t.seasonStart+SEASON_DURATION))return fail;
  if(!Array.isArray(op.nodes)||op.nodes.length!==3||!Number.isSafeInteger(op.cleared)||op.cleared<0||op.cleared>3||!Array.isArray(op.cargo)||op.cargo.length!==op.cleared||!['active','ready','interrupted'].includes(op.status)||(op.status==='ready')!==(op.cleared===3))return fail;
  if(op.nodes.some(n=>!Number.isSafeInteger(n.bones)||n.bones<0)||op.cargo.some((c,i)=>c.bones!==op.nodes[i].bones||!same(c.fossil,op.nodes[i].fossil)))return fail;
  return held===signature(op,t)?{ok:true}:fail;
 }catch{return fail;}
}
/** Only extraction commits evidence; partial or lost runs do not advance chains. */
export function settleDiscovery(save){
 const check=validateDiscovery(save);if(!check.ok)return check;
 const op=save.operations?.active;if(!op?.discovery)return {ok:true};
 const ledger=readExploration(save.operations.exploration),t=op.discovery;
 if(op.cleared!==3)return {ok:true,ledger,completed:false};
 if(ledger.total>=1000000)return {ok:false,reason:'Discovery record is full. Cargo remains held.'};
 ledger.last[t.region]=t.slot;ledger.total++;
 if(t.hunt!==-1)ledger.steps[t.hunt]++;
 if(t.seasonStart!==null)ledger.season.points=Math.min(18,ledger.season.points+1);
 const challenges=creditSeasonChallenges(save.operations.seasonChallenges,ledger,op);
 if(!challenges.ok)return challenges;
 return {ok:true,ledger,completed:true,seasonChallenges:challenges.ledger};
}
