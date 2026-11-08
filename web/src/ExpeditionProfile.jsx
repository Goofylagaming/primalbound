import React,{useState} from 'react';
import {speciesForDino,encounters} from './game.js';
import {companionFavourites} from './companionShortlist.js';
import {FORMATION_POSITIONS} from './packPresets.js';
import {gearDefinition} from './equipmentCatalog.js';
import {packShareCode,packShareSnapshot,readPackShareCode,reviewSharedFormation} from './packShare.js';
import {RIFT_TITLES} from './ancientRiftRoutes.js';

function PackCard({pack,label}){
 return <section className="panel" aria-label={label}>
  <h2>{label}</h2>
  <p>Prime mastery: {pack.mastery??'None'}</p>
  <ol>{pack.members.map((member,index)=><li key={index}>
   <strong>{FORMATION_POSITIONS[index]} · {speciesForDino({id:member.species}).species}</strong>
   <p>{member.behaviour} · Talents {member.talents.join(' / ')} (Ferocity, Fortitude, Survival Instinct)</p>
   <p>{member.gear.filter(Boolean).map(id=>gearDefinition(id).name).join(' · ')||'No gear'}</p>
  </li>)}</ol>
 </section>;
}

export default function ExpeditionProfile({save,onApplyFormation,blocked}){
 const [code,setCode]=useState('');
 const [imported,setImported]=useState(null);
 const [error,setError]=useState('');
 const [review,setReview]=useState(null);
 const [message,setMessage]=useState('');
 const favourites=companionFavourites(save);
 const owned=save.dinos.filter(dino=>dino.owned);
 const riftDepth=save.ancientRift?.bestDepth??save.ancientRift?.weekly?.depth??0;
 const riftTitle=RIFT_TITLES.filter(entry=>riftDepth>=entry.depth).at(-1);
 return <div className="panel">
  <h1>Expedition Profile</h1>
  <p>{Math.min(save.stage-1,encounters.length).toLocaleString()} stages cleared · {save.wins.toLocaleString()} victories · {owned.length} companions</p>
  <p>Favourites: {owned.filter(dino=>favourites.has(dino.id)).map(dino=>dino.name||speciesForDino(dino)?.name).join(', ')||'None selected'}</p>
  <p>{save.trophyHall?.display?.length??0} Trophy Hall displays · {Object.values(save.speciesMastery??{}).filter(wins=>wins>=10).length} ranked species</p>
  {riftDepth>0&&<p>Best Rift depth: {riftDepth.toLocaleString()}{riftTitle?' · '+riftTitle.title:''}</p>}
  <PackCard pack={packShareSnapshot(save)} label="Your active pack"/>
  <label>Pack share code<textarea readOnly value={packShareCode(save)} onFocus={event=>event.target.select()}/></label>
  <p>Share this code to show formation, species, talents, behaviours, gear names and Prime mastery.</p>
  <label>Paste a pack share code<textarea value={code} maxLength={2500} onChange={event=>{setCode(event.target.value);setImported(null);setReview(null);setError('');setMessage('');}}/></label>
  <button type="button" onClick={()=>{
   const pack=readPackShareCode(code);setImported(pack);setError(pack?'':'Invalid or unsupported pack share code.');
  }}>Preview shared pack</button>
  {error&&<p role="alert">{error}</p>}
  {imported&&<><PackCard pack={imported} label="Shared pack preview"/>
   <button type="button" disabled={blocked} onClick={()=>{
    const next=reviewSharedFormation(save,code);setReview(next.ok?next:null);setError(next.ok?'':next.reason);setMessage('');
   }}>Review formation import</button>
  </>}
  {review&&<section className="panel" aria-label="Confirm formation import">
   <h2>Use your companions in this order</h2>
   <ol>{review.members.map(id=>{
    const dino=save.dinos.find(companion=>companion.id===id);
    return <li key={id}>{dino?.name||speciesForDino(dino)?.name||'Unavailable companion'}</li>;
   })}</ol>
   <p>This changes your active pack and formation only.</p>
   <button type="button" disabled={blocked} onClick={async()=>{
    const result=await onApplyFormation(code,review.token);
    setReview(null);setError(result.ok?'':result.reason);setMessage(result.ok?'Shared formation applied.':'');
   }}>Apply shared formation</button>
   <button type="button" onClick={()=>setReview(null)}>Cancel</button>
  </section>}
  <p role="status">{message}</p>
 </div>;
}
