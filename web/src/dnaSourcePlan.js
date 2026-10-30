import {HYBRID_SPECIES,hybridCost,normalizeGenetics,dnaKey,dnaAmount} from './genetics.js';

/** Read-only campaign source index. Claimed stages never become farmable again. */
export function dnaSourcePlan(save,hybridId,catalog,{tier=null}={}){
 const hybrid=HYBRID_SPECIES.find(h=>h.id===hybridId);
 if(!hybrid||!Array.isArray(catalog)||!Number.isSafeInteger(save?.stage)||save.stage<1)return {ok:false,reason:'DNA source information is unavailable.'};
 const claimed=new Set(Array.isArray(save.claimed)?save.claimed:[]),seen=new Set();
 const sources=catalog.filter(e=>{
  if(!e?.boss||e.mutation?.id!==hybrid.bossId||!Number.isSafeInteger(e.global)||e.global<1||!Number.isInteger(e.tier)||e.tier<2||e.tier>10||seen.has(e.global))return false;
  seen.add(e.global);return true;
 }).map(e=>({stage:e.global,tier:e.tier,biome:e.biome,amount:dnaAmount(e),state:claimed.has(dnaKey(e))?'recovered':e.global<save.stage?'recoverable':'uncleared'})).sort((a,b)=>a.stage-b.stage);
 const ready=sources.filter(s=>s.state==='recoverable'),future=sources.filter(s=>s.state==='uncleared');
 const tiers=[...new Set(sources.map(s=>s.tier))].sort((a,b)=>a-b).map(id=>({id,count:sources.filter(s=>s.tier===id).length}));
 const selectedTier=tier??ready[0]?.tier??future[0]?.tier??tiers[0]?.id??null;
 if(tier!==null&&!tiers.some(t=>t.id===tier))return {ok:false,reason:'Choose a tier containing this guardian.'};
 const priority={recoverable:0,uncleared:1,recovered:2};
 const selected=sources.filter(s=>s.tier===selectedTier).sort((a,b)=>priority[a.state]-priority[b.state]||a.stage-b.stage);
 const current=normalizeGenetics(save.genetics).dna[hybrid.bossId]||0,cost=hybridCost(hybrid);
 const owned=!!save.dinos?.find(d=>d.id===hybrid.id)?.owned;
 return {ok:true,hybrid,current,required:cost.dna,owned,shortfall:owned?0:Math.max(0,cost.dna-current),recoverableDNA:ready.reduce((sum,s)=>sum+s.amount,0),recoverableCount:ready.length,remainingSources:future.length,nextSource:ready[0]||future[0]||null,tiers,selectedTier,sources:selected,totalSources:sources.length};
}
