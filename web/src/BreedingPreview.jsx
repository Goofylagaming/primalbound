import React from 'react';
import {Dna,Clock,Coins,Leaf,Info} from 'lucide-react';
import {GENES} from './breeding.js';
import './fieldwork.css';
const pct=n=>`${Math.round(n*10000)/100}%`;
const geneName=id=>GENES.find(g=>g.id===id)?.name||id;
export default function BreedingPreview({plan}){
 return <section className="breeding-plan" aria-label="Breeding outcome preview"><h3><Dna size={17}/>Before you breed</h3>
  <div className="bp-costs"><span><Coins size={14}/>{plan.cost.bones.toLocaleString()} Bones</span><span><Leaf size={14}/>{plan.cost.herbs} Herbs</span><span><Clock size={14}/>6h parent rest</span></div>
  {plan.reason&&<p className="bp-warning">{plan.reason}</p>}
   {plan.sharedAncestors?.length>0&&<p className="bp-warning" data-testid="breeding-shared-ancestors">Shared ancestors: {plan.sharedAncestors.map(ancestor=>ancestor.name).join(' · ')}.</p>}
  {plan.hasForecast&&<><div className="bp-facts"><strong>Generation {plan.generation}</strong><span>Incubation: {plan.duration/60000} minutes</span></div>
   <h4>Possible species</h4><div className="bp-species">{plan.speciesOutcomes.map(s=><span key={s.id}><b>{s.name}</b><em>{pct(s.chance)}</em></span>)}</div>
   <p className="bp-note">The hatchling takes one parent’s species—not a new hybrid. DNA Lab hybrids remain a separate system.</p>
   <details><summary>Inherited gene combinations ({plan.geneOutcomes.length})</summary><div className="bp-outcomes">{plan.geneOutcomes.map(o=><div key={o.genes.join('|')}><span><strong>{o.genes.map(geneName).join(' + ')}</strong><small>+{Math.round((o.bonus.attack-1)*100)}% Attack · +{Math.round((o.bonus.hp-1)*100)}% Health</small></span><b>{pct(o.chance)}</b></div>)}</div></details>
   <details><summary>Mutation inheritance · {pct(1-plan.noMutationChance)} chance</summary><p>At most one parental mutation can be inherited. Repeated entries in the parental pool carry their actual selection weight.</p>{plan.mutations.map(m=><div className="bp-mutation" key={m.id}><span>{m.id.replace(/[-_]/g,' ')}</span><b>{pct(m.chance)}</b></div>)}<div className="bp-mutation"><span>No inherited mutation</span><b>{pct(plan.noMutationChance)}</b></div></details>
  </>}
  <p className="bp-note"><Info size={12}/>This preview does not spend resources or roll an egg. Outcomes are chosen only after confirmation.</p>
 </section>;
}
