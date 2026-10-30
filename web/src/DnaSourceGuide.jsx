import React,{useState} from 'react';
import {dnaSourcePlan} from './dnaSourcePlan.js';
import {biomes,encounters,money} from './game.js';
import {MUTANT_BOSSES} from './mutantBosses.js';

const PAGE_SIZE=5;
const stateText={recoverable:'Ready to recover',uncleared:'Not yet cleared',recovered:'DNA already recovered'};
export default function DnaSourceGuide({save,hybrid}){
 const [tier,setTier]=useState(null),[page,setPage]=useState(0);
 const plan=dnaSourcePlan(save,hybrid.id,encounters,{tier});
 if(!plan.ok)return <p>{plan.reason}</p>;
 const boss=MUTANT_BOSSES.find(b=>b.id===hybrid.bossId);
 const pages=Math.max(1,Math.ceil(plan.sources.length/PAGE_SIZE)),currentPage=Math.min(page,pages-1);
 const rows=plan.sources.slice(currentPage*PAGE_SIZE,(currentPage+1)*PAGE_SIZE);
 return <details className="gene-sources">
  <summary>Find {hybrid.name} DNA</summary>
  <div className="gene-source-body">
   <strong>{boss?.name||hybrid.species}</strong>
   <p>{plan.owned?'Hybrid already evolved. Further DNA hunting is optional.':plan.shortfall?`Need ${plan.shortfall} more ${hybrid.name} DNA (${plan.current}/${plan.required}).`:'DNA requirement met. Evolution still needs its stage, Bones and Shards.'}</p>
   {plan.recoverableCount>0&&<p className="gene-source-ready">{plan.recoverableCount} cleared source{plan.recoverableCount===1?'':'s'} with {plan.recoverableDNA} unclaimed DNA rewards. Use Recover Combat DNA above.</p>}
   {!plan.owned&&plan.shortfall>0&&plan.nextSource?.state==='uncleared'&&<p>Next source: Tier {plan.nextSource.tier}, Stage {money(plan.nextSource.stage)} · {plan.nextSource.amount} DNA on its first clear.</p>}
   {!plan.nextSource&&<p>No unrecovered campaign sources remain for this guardian.</p>}
   <label htmlFor={'dna-tier-'+hybrid.id}>Source tier</label>
   <select id={'dna-tier-'+hybrid.id} value={plan.selectedTier??''} disabled={!plan.tiers.length} onChange={e=>{setTier(Number(e.target.value));setPage(0);}}>
    {plan.tiers.map(t=><option key={t.id} value={t.id}>Tier {t.id} · {t.count} sources</option>)}
   </select>
   <ol className="gene-source-list">{rows.map(source=><li key={source.stage}>
    <span><strong>Stage {money(source.stage)}</strong><small>{biomes[source.biome]?.name||'Campaign guardian'}</small></span>
    <span>{source.amount} DNA</span><small className={'gene-source-state '+source.state}>{stateText[source.state]}</small>
   </li>)}</ol>
   {pages>1&&<div className="gene-source-pages"><button type="button" aria-label={'Previous DNA sources for '+hybrid.name} disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Previous</button><span>{currentPage+1} / {pages}</span><button type="button" aria-label={'Next DNA sources for '+hybrid.name} disabled={currentPage===pages-1} onClick={()=>setPage(currentPage+1)}>Next</button></div>}
   <p className="gene-source-rule">DNA is earned once per guardian stage. Replaying a recovered stage grants no more DNA. Viewing future sources does not unlock them.</p>
  </div>
 </details>;
}
