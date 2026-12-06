import React from 'react';
import {SPECIES_MASTERY_RANKS} from './speciesMastery.js';
import './speciesMastery.css';

export default function SpeciesMasteryCard({species,wins=0}){
 if(species.group==='Hybrids')return null;
 const earned=SPECIES_MASTERY_RANKS.filter(rank=>wins>=rank.wins);
 const next=SPECIES_MASTERY_RANKS[earned.length];
 return <section className="species-mastery" data-rank={earned.length} aria-label={species.species+' mastery'}>
  <h4>Species Mastery</h4>
  <p>{wins} campaign victories · {earned.at(-1)?.title??'Unranked'}</p>
  {next&&<p><progress max={next.wins} value={wins} aria-label="Progress to next mastery title"/> {next.wins-wins} more to {next.title}</p>}
  {earned.length>0&&<ul aria-label="Earned mastery titles">{earned.map(rank=><li key={rank.wins}>{rank.title}</li>)}</ul>}
 </section>;
}
