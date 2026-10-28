import {normalizePackBonds,BOND_ALPHABET} from './packBondState.js';
const index=(a,b)=>Math.max(a,b)*(Math.max(a,b)-1)/2+Math.min(a,b);
export function bondRank(ventures){
 const rank=ventures>=25?3:ventures>=10?2:ventures>=3?1:0;
 return {rank,name:['New partners','Familiar','Trusted','Bonded'][rank],next:[3,10,25,null][rank],rareBonus:rank/100};
}
export function sharedVentures(state,a,b){
 const x=state.members.indexOf(a),y=state.members.indexOf(b);
 return x<0||y<0||x===y?0:BOND_ALPHABET.indexOf(state.pairs[index(x,y)]);
}
export function packBondPairs(save,crew){
 const state=normalizePackBonds(save.packBonds,save.dinos),owned=new Set((save.dinos||[]).filter(d=>d.owned).map(d=>d.id));
 const ids=[...new Set(crew||[])].filter(id=>owned.has(id)).sort(),pairs=[];
 for(let hi=1;hi<ids.length;hi++)for(let lo=0;lo<hi;lo++){const pair=[ids[lo],ids[hi]],ventures=sharedVentures(state,...pair);pairs.push({pair,ventures,...bondRank(ventures)});}
 return pairs.sort((a,b)=>b.ventures-a.ventures||(a.pair.join(':')<b.pair.join(':')?-1:1));
}
export function strongestPackBond(save,crew){
 const best=packBondPairs(save,crew)[0];
 return best?.rank?{version:1,pair:best.pair,ventures:best.ventures,rank:best.rank,rareBonus:best.rareBonus}:null;
}
