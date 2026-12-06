import React,{useMemo,useState} from 'react';
import {species} from './game.js';
import {RECESSIVE_TRAITS} from './recessiveGenetics.js';
import {GENES,speciesIdOf} from './breeding.js';
import {breedingPartnerAdvice} from './breedingAdvice.js';
export default function BreedingAdviser({save,now,onNavigate}){
  const owned=save.dinos.filter(d=>d.owned),first=owned.find(d=>d.level>=25&&!d.retired)||owned[0];
  const [selected,setSelected]=useState(first?.id||''),[speciesId,setSpeciesId]=useState(speciesIdOf(first)||''),[geneId,setGeneId]=useState(''),[copies,setCopies]=useState(1),[recessiveId,setRecessiveId]=useState('');
  const parent=owned.find(d=>d.id===selected)||first;
  const diet=species.find(s=>s.id===speciesIdOf(parent))?.diet;
  const targets=species.filter(s=>s.diet===diet&&owned.some(d=>speciesIdOf(d)===s.id));
  const target=targets.some(s=>s.id===speciesId)?speciesId:speciesIdOf(parent);
  const advice=useMemo(()=>breedingPartnerAdvice(save,parent?.id,{speciesId:target,geneId,copies,recessiveId},species,now),[save,parent?.id,target,geneId,copies,recessiveId,now]);
  return <section aria-label="Breeding target adviser"><h3>Find a partner for your breeding target</h3>
    <p>Choose one parent, then compare up to six partners. Ready pairs come first, followed by the highest target chance. This uses the current gene and recessive inheritance rules. Sequencing can reveal carrier alleles; unsequenced parents count as dominant.</p>
    <div className="ph-controls">
      <label>First parent<select aria-label="Adviser first parent" value={parent?.id||''} onChange={e=>{const d=owned.find(d=>d.id===e.target.value);setSelected(e.target.value);setSpeciesId(speciesIdOf(d));}}>{owned.map(d=><option key={d.id} value={d.id}>{d.name||species.find(s=>s.id===speciesIdOf(d))?.name||d.id} · {species.find(s=>s.id===speciesIdOf(d))?.species} · {d.id}</option>)}</select></label>
      <label>Target offspring species<select aria-label="Target offspring species" value={target||''} onChange={e=>setSpeciesId(e.target.value)}>{targets.map(s=><option key={s.id} value={s.id}>{s.species}</option>)}</select></label>
      <label>Target gene<select aria-label="Target inherited gene" value={geneId} onChange={e=>setGeneId(e.target.value)}><option value="">Any genes</option>{GENES.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
      <label>Expressed recessive target<select aria-label="Target recessive trait" value={recessiveId} onChange={e=>setRecessiveId(e.target.value)}><option value="">Any recessive traits</option>{RECESSIVE_TRAITS.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      <label>Required copies<select aria-label="Target gene copies" value={copies} disabled={!geneId} onChange={e=>setCopies(Number(e.target.value))}><option value={1}>At least one copy</option><option value={2}>Two copies</option></select></label>
    </div>
    <p role="status">{advice.rows.length?`${advice.rows.length} of ${advice.matching} matching partners shown.`:advice.reason}</p>
    <div className="ph-cards">{advice.rows.map(row=><article key={row.id}><h4>{row.name}</h4><p>{row.species} · {row.id}</p><strong className="ph-number">{(row.chance*100).toFixed(2)}%</strong><p>Chance of the selected species, gene and optional recessive target in one egg. Each egg is a new roll; this is not a guarantee.</p><p>{row.plan.ok?'Ready to breed under the current Hatchery rules.':row.plan.reason}</p><small>{row.plan.cost.bones.toLocaleString('en-AU')} Bones + {row.plan.cost.herbs} Herbs · {Math.ceil(row.plan.duration/60000)} minute incubation</small></article>)}</div>
    <p>Forecast only. No egg is created, no resources are spent, and no parent selection is changed by this screen.</p><button type="button" onClick={()=>onNavigate('hatchery')}>Open Hatchery to review breeding</button>
  </section>;
}
