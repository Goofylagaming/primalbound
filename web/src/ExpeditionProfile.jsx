import ExpeditionChronicle from './ExpeditionChronicle.jsx';
import React,{useState} from 'react';
import {speciesForDino,species,encounters,expeditionAscension,money} from './game.js';
import {companionFavourites} from './companionShortlist.js';
import {FORMATION_POSITIONS,formationOrder} from './packPresets.js';
import {gearDefinition} from './equipmentCatalog.js';
import {packShareCode,packShareSnapshot,readPackShareCode,reviewSharedFormation} from './packShare.js';
import {RIFT_TITLES} from './ancientRiftRoutes.js';
import {combatPower} from './endgame.js';
import {trophyHallView} from './trophyHall.js';
import {reviewSeasonTitle} from './seasonTitleActions.js';
import {seasonTitleName,seasonTitleView} from './seasonTitleState.js';

const rarityOrder=['Common','Uncommon','Rare','Epic','Legendary'];
const companionName=dino=>dino.name||speciesForDino(dino)?.name||dino.id;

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

export default function ExpeditionProfile({save,onApplyFormation,onApplyTitle,blocked}){
 const [code,setCode]=useState('');
 const [imported,setImported]=useState(null);
 const [error,setError]=useState('');
 const [review,setReview]=useState(null);
 const [message,setMessage]=useState('');
 const [titleError,setTitleError]=useState('');
 const [titleReview,setTitleReview]=useState(null);
 const [titleMessage,setTitleMessage]=useState('');
 const titles=seasonTitleView(save);
 function planTitle(equip){
  const next=reviewSeasonTitle(save,{equip});
  setTitleReview(next.ok?next:null);setTitleError(next.ok?'':next.reason);setTitleMessage('');
 }
 const favourites=companionFavourites(save);
 const owned=save.dinos.filter(dino=>dino.owned);
 const known=new Set(owned.map(dino=>dino.speciesId||dino.id));
 const rarest=owned.reduce((best,dino)=>!best||rarityOrder.indexOf(speciesForDino(dino)?.rarity)>rarityOrder.indexOf(speciesForDino(best)?.rarity)?dino:best,null);
 const byId=new Map(owned.map(dino=>[dino.id,dino]));
 const active=formationOrder(save).map(id=>byId.get(id)).filter(Boolean);
 const packPower=combatPower(active,save.idle,save.inventory,save.titans,save)*expeditionAscension(save.stage);
 const trophies=trophyHallView(save);
 const riftDepth=save.ancientRift?.bestDepth??save.ancientRift?.weekly?.depth??0;
 const riftTitle=RIFT_TITLES.filter(entry=>riftDepth>=entry.depth).at(-1);
 return <div className="panel">
  <h1>Expedition Profile</h1>
  <p>{Math.min(save.stage-1,encounters.length).toLocaleString()} stages cleared · {save.wins.toLocaleString()} victories · {owned.length} companions</p>
  <p>Favourites: {owned.filter(dino=>favourites.has(dino.id)).map(companionName).join(', ')||'None selected'}</p>
  {rarest&&<p>Rarest companion: {companionName(rarest)} · {speciesForDino(rarest)?.rarity}</p>}
  <p>Active pack power: {money(packPower)}</p>
  <section className="season-titles" aria-label="Season titles">
   <h2>Season titles</h2>
   <p>One cosmetic Season Zero title can be shown here. It does not change pack power, share codes or community profiles.</p>
   {titles.earned.length===0?<p>No Season Zero title earned.</p>:<>
    <p>{titles.equipped?`Equipped title: ${seasonTitleName(titles.equipped)}`:'No season title is equipped.'}</p>
    <ul>{titles.earned.map(id=><li key={id}>{seasonTitleName(id)}{titles.equipped===id?' · equipped':''}</li>)}</ul>
    {titles.earned.filter(id=>id!==titles.equipped).map(id=><button type="button" key={id} disabled={blocked} onClick={()=>planTitle(id)}>Equip {seasonTitleName(id)}</button>)}
    {titles.equipped&&<button type="button" disabled={blocked} onClick={()=>planTitle(null)}>Unequip season title</button>}
   </>}
   {titleError&&<p role="alert">{titleError}</p>}
   {titleReview&&<section className="panel" aria-label="Season title review">
    <h2>{titleReview.review.title?`Equip ${titleReview.review.title}`:'Remove the equipped season title'}</h2>
    <p>This changes the equipped title only. Bones, Prime Essence, Shards and pack power stay the same.</p>
    <button type="button" disabled={blocked} onClick={async()=>{
     const result=await onApplyTitle(titleReview);
     setTitleReview(null);setTitleError(result?.ok?'':result?.reason||'No change was committed.');setTitleMessage(result?.ok?result.message:'');
    }}>Confirm season title</button>
    <button type="button" onClick={()=>setTitleReview(null)}>Cancel season title review</button>
   </section>}
   <p role="status">{titleMessage}</p>
  </section>
  <p>Codex collection: {known.size}/{species.length} species · {Object.values(save.speciesMastery??{}).filter(wins=>wins>=10).length} ranked species</p>
  <section aria-label="Trophy showcase"><h2>Trophy showcase</h2>
   <p>{trophies.earned}/{trophies.total} trophies earned</p>
   {trophies.display.length?<ul>{trophies.display.map(trophy=><li key={trophy.id}>{trophy.title}</li>)}</ul>:<p>Choose earned trophies in the Trophy Hall to display them here.</p>}
  </section>
  {riftDepth>0&&<p>Best Rift depth: {riftDepth.toLocaleString()}{riftTitle?' · '+riftTitle.title:''}</p>}
  <ExpeditionChronicle save={save} share/>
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
