import React,{useState} from 'react';
import {GENES} from './breeding.js';
import {species,speciesForDino} from './game.js';
import {breedingProjectChance,breedingProjectMatches,saveBreedingProject} from './breedingProject.js';

export default function BreedingProjectPanel({save,plan,onSave,disabled}){
 const project=save.breedingProject;
 const [target,setTarget]=useState(project?.speciesId??'rex');
 const [genes,setGenes]=useState(project?.genes??['apex','shell']);
 const [message,setMessage]=useState('');
 const matches=project?breedingProjectMatches(save,project):[];
 const chance=project?breedingProjectChance(plan,project):null;
 function update(next){
  const result=onSave(current=>saveBreedingProject(current,next,species));
  setMessage(result.ok?(next?'Breeding project saved.':'Breeding project cleared.'):result.reason);
 }
 return <section className="panel breeding-plan" aria-label="Breeding project">
  <h2>Breeding Project</h2>
  <p>Choose a target species and gene pair. The project checks your hatched companions and shows the current pair’s chance of matching.</p>
  <div className="family-tree-filters">
   <label>Target species<select value={target} onChange={event=>setTarget(event.target.value)}>{species.map(entry=><option key={entry.id} value={entry.id}>{entry.species}</option>)}</select></label>
   {genes.map((gene,index)=><label key={index}>Target gene {index+1}<select value={gene} onChange={event=>setGenes(previous=>previous.map((value,i)=>i===index?event.target.value:value))}>
    {GENES.map(entry=><option key={entry.id} value={entry.id}>{entry.name}</option>)}
   </select></label>)}
  </div>
  <button type="button" disabled={disabled} onClick={()=>update({speciesId:target,genes})}>Save breeding project</button>
  {project&&<><button type="button" disabled={disabled} onClick={()=>update(null)}>Clear project</button>
   <h3>{speciesForDino({id:project.speciesId})?.species} · {project.genes.map(id=>GENES.find(gene=>gene.id===id).name).join(' + ')}</h3>
   <p>{matches.length?matches.length+' matching hatchling(s)':'No matching hatchlings yet'}</p>
   {matches.length>0&&<ul>{matches.map(dino=><li key={dino.id}>{dino.name||speciesForDino(dino)?.name}</li>)}</ul>}
   {chance!==null&&<p>Selected pair: {Math.round(chance*10000)/100}% chance per egg</p>}
  </>}
  <p role="status">{message}</p>
 </section>;
}
