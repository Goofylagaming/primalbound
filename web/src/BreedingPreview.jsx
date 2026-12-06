import React from 'react';
import {genotypeLabel} from './recessiveGenetics.js';
import {Dna,Clock,Coins,Leaf,Info} from 'lucide-react';
import {GENES} from './breeding.js';
import {speciesForDino} from './game.js';
import {growthPercent} from './growth.js';
import {mutationBonus} from './endgame.js';
import './fieldwork.css';
const pct=n=>`${Math.round(n*10000)/100}%`;
const geneName=id=>GENES.find(g=>g.id===id)?.name||id;
const nameOf=dino=>dino.name||speciesForDino(dino)?.name||dino.id;
const mutationName=id=>id.replace(/[-_]/g,' ');
const bonusPct=multiplier=>Math.round((multiplier-1)*100);
export default function BreedingPreview({plan,parents=[]}){
 const mutationOutcomes=plan.hasForecast?[
  ...(plan.noMutationChance>0?[{id:null,chance:plan.noMutationChance,bonus:mutationBonus({})}]:[]),
  ...plan.mutations.map(outcome=>({...outcome,bonus:mutationBonus({mutations:[outcome.id]})})),
 ]:[];
 const range=stat=>{
  const values=mutationOutcomes.map(outcome=>bonusPct(outcome.bonus[stat]));
  return Math.min(...values)+'–'+Math.max(...values)+'%';
 };
 return <section className="breeding-plan" aria-label="Breeding outcome preview"><h3><Dna size={17}/>Before you breed</h3>
  {parents.length===2&&parents.every(Boolean)&&<table className="bp-parent-comparison">
   <caption>Compare selected parents</caption>
   <thead><tr><th scope="col">Trait</th>{parents.map((dino,index)=><th key={index} scope="col">{nameOf(dino)}</th>)}</tr></thead>
   <tbody>{[
    ['Species',dino=>speciesForDino(dino)?.species],
    ['Diet',dino=>speciesForDino(dino)?.diet],
    ['Growth',dino=>growthPercent(dino)+'%'],
    ['Generation',dino=>dino.generation||'Founder'],
    ['Mutations',dino=>(dino.mutations??[]).map(mutationName).join(', ')||'None'],
   ].map(([label,value])=><tr key={label}><th scope="row">{label}</th>{parents.map((dino,index)=><td key={index}>{value(dino)}</td>)}</tr>)}</tbody>
  </table>}
  <div className="bp-costs"><span><Coins size={14}/>{plan.cost.bones.toLocaleString()} Bones</span><span><Leaf size={14}/>{plan.cost.herbs} Herbs</span><span><Clock size={14}/>6h parent rest</span></div>
  {plan.reason&&<p className="bp-warning">{plan.reason}</p>}
   {plan.sharedAncestors?.length>0&&<p className="bp-warning" data-testid="breeding-shared-ancestors">Shared ancestors: {plan.sharedAncestors.map(ancestor=>ancestor.name).join(' · ')}.</p>}
  {plan.hasForecast&&<><div className="bp-facts"><strong>Generation {plan.generation}</strong><span>Incubation: {plan.duration/60000} minutes</span></div>
   <p className="bp-note">Hatchling development adds +2% innate Attack every 10% natural Growth, plus +5% at 75% and another +5% at 100%, for up to +30%.</p>
   {plan.carePercent>0&&<p className="bp-note">Sanctuary and Legacy care: {plan.carePercent}% shorter new-egg incubation after Nursery Shelter; minimum 15 minutes.</p>}
   <details><summary>Recessive trait inheritance</summary><p>Unsequenced parents count as dominant. Sequence companions in Journal → Legacy & Collections → Genetics to reveal carrier alleles. New eggs inherit a fixed genome at creation.</p>{(plan.recessiveOutcomes||[]).map(trait=><div key={trait.id}><h4>{trait.name} · {trait.first} × {trait.second}</h4><p>Expressed effect: {trait.effect}. A single recessive allele is only a carrier.</p>{trait.outcomes.filter(o=>o.chance>0).map(o=><p key={o.copies}>{genotypeLabel(o.copies,trait.allele)} · {o.copies===2?'Expressed':o.copies===1?'Carrier':'Dominant'} · {pct(o.chance)}</p>)}</div>)}</details>
   <h4>Possible species</h4><div className="bp-species">{plan.speciesOutcomes.map(s=><span key={s.id}><b>{s.name}</b><em>{pct(s.chance)}</em></span>)}</div>
   <p className="bp-note">The hatchling takes one parent’s species—not a new hybrid. DNA Lab hybrids remain a separate system.</p>
   <details><summary>Inherited gene combinations ({plan.geneOutcomes.length})</summary><div className="bp-outcomes">{plan.geneOutcomes.map(o=><div key={o.genes.join('|')}><span><strong>{o.genes.map(geneName).join(' + ')}</strong><small>+{Math.round((o.bonus.attack-1)*100)}% Attack · +{Math.round((o.bonus.hp-1)*100)}% Health</small></span><b>{pct(o.chance)}</b></div>)}</div></details>
   <details><summary>Mutation inheritance · {pct(1-plan.noMutationChance)} chance</summary>
    <p>Mutation-only bonus range: {range('attack')} Attack · {range('hp')} Health.</p>
    <p>At most one parental mutation can be inherited. Repeated entries in the parental pool carry their actual selection weight.</p>
    {mutationOutcomes.map(outcome=><div className="bp-mutation" key={outcome.id??'none'}><span>{outcome.id?mutationName(outcome.id):'No inherited mutation'} · +{bonusPct(outcome.bonus.attack)}% Attack · +{bonusPct(outcome.bonus.hp)}% Health</span><b>{pct(outcome.chance)}</b></div>)}
   </details>
  </>}
  <p className="bp-note"><Info size={12}/>This preview does not spend resources or roll an egg. Outcomes are chosen only after confirmation.</p>
 </section>;
}
