/** Research-only rank ladder. Not imported by the game or accepted as Frontier IDs. */
import {PRIME_FRONTIER_HUNTS,primeFrontierEncounter} from '../src/primeFrontier.js';
import {ASCENT_RANKS} from '../src/primeAscentRecords.js';
const healthFactors=[32,64,32,32,64];
export function ascentRankPrototype(family,rank,encounters){
 const index=PRIME_FRONTIER_HUNTS.findIndex(h=>h.id===family),rankIndex=ASCENT_RANKS.indexOf(rank);
 if(index<0||rankIndex<0)return null;
 const original=primeFrontierEncounter(family,encounters);if(!original)return null;
 const encounter=structuredClone(original),mechanic=encounter.primeFrontier.mechanic;
 const id=`ascent-prototype-${family}-${rank}`;
 encounter.name=`${PRIME_FRONTIER_HUNTS[index].name} / ${rank} prototype`;
 encounter.primeFrontier={...encounter.primeFrontier,id,mechanic:{...mechanic,period:rankIndex===2?Math.max(2,mechanic.period-1):mechanic.period},healthMultiplier:encounter.primeFrontier.healthMultiplier*healthFactors[index],attackMultiplier:encounter.primeFrontier.attackMultiplier*(rankIndex===0?50:rankIndex===1?100:300)};
 if(rankIndex===0)delete encounter.mutation;
 encounter.ascentPrototype={family,rank,version:1,researchOnly:true};
 return encounter;
}

