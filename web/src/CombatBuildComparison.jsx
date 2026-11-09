import React,{useEffect,useState} from 'react';
import {activeSetBonuses} from './equipmentSets.js';
import './combatBuildComparison.css';

const number=new Intl.NumberFormat('en-AU',{maximumFractionDigits:0});
const fmt=value=>number.format(value);
const delta=value=>(value>0?'+':'')+fmt(value);
const positions={frontline:'Frontline',centre:'Centre',rear:'Rear'};
const readable=value=>value.charAt(0).toUpperCase()+value.slice(1);

function BuildSide({profile,label}){
 return <section className="cbp-side" aria-label={label}><h5>{label}</h5>
  <p className="cbp-crew">{profile.units.map(unit=>unit.name).join(' → ')}</p>
  <p><strong>Team effects:</strong> {profile.synergies.length?profile.synergies.map(effect=>effect.description).join(' · '):'None for this pack.'}</p>
  <p><strong>Formation effect:</strong> {profile.formationSynergy?.description||'None for this order.'}</p>
  <details><summary>Companions, abilities and set effects</summary>{profile.units.map(unit=><div className="cbp-unit" key={unit.id}>
   <h6>{positions[unit.position]} · {unit.name}</h6>
   <p>{unit.role} · {readable(unit.behaviour)} · Starting Attack {fmt(unit.startingAttack)} · Starting Health {fmt(unit.startingHealth)}</p>
   <p><strong>Ability:</strong> {unit.ability}{unit.skill?' — '+unit.skill:''}</p>
   <p><strong>Position:</strong> {unit.positionBonus?.label||'No role-specific position bonus.'}</p>
   {activeSetBonuses(unit.equipmentSets).map(effect=><p key={effect.key}><strong>{effect.name} {effect.pieces}-piece:</strong> {effect.text}</p>)}
   {!activeSetBonuses(unit.equipmentSets).length&&<p>No active equipment set bonus.</p>}
  </div>)}</details>
 </section>;
}

export default function CombatBuildComparison({save,planned,battleActive=false}){
 const [loaded,setLoaded]=useState(null),[failed,setFailed]=useState(false);
 useEffect(()=>{
  let active=true;
  import('./equipmentBuildComparison.js').then(module=>{if(active)setLoaded(module);}).catch(()=>{if(active)setFailed(true);});
  return ()=>{active=false;};
 },[]);
 // Calculate from current props, never from the save captured when the module request started.
 const result=loaded?loaded.equipmentBuildComparison(save,planned,{battleActive}):null;
 return <section className="cbp-panel" aria-label="Combat build comparison">
  <h4>Combat build comparison</h4>
  {!loaded&&!failed&&<p role="status">Loading combat comparison…</p>}
  {failed&&<p role="status">Combat comparison could not load. Cancel and reload the page to retry. The equipment review remains available; this preview has changed nothing.</p>}
  {result&&!result.ok&&<p role="status">{result.reason}</p>}
  {result?.ok&&<>
   <p className="cbp-caption">Current battle party → Saved battle build · Campaign starting stats</p>
   <div className="cbp-metrics">
    {[['attack','Starting Attack',result.before.startingAttack,result.after.startingAttack,result.delta.startingAttack],['health','Starting Health',result.before.startingHealth,result.after.startingHealth,result.delta.startingHealth]].map(([key,label,before,after,change])=><div className="cbp-metric" key={key}>
     <span>{label}</span><strong><span data-testid={'combat-before-'+key}>{fmt(before)}</span> → <span data-testid={'combat-after-'+key}>{fmt(after)}</span></strong>
     <small data-testid={'combat-delta-'+key}>Change: {delta(change)}</small>
    </div>)}
   </div>
   <p className="cbp-notice">{result.after.notice} These are current campaign stats, not the crew snapshot or temporary perks of an ongoing Rift or expedition.</p>
   <div className="cbp-sides"><BuildSide profile={result.before} label="Current battle party"/><BuildSide profile={result.after} label="Saved battle build"/></div>
   <p className="cbp-caption">Preview only. No gear, companions, currency or saves change until you confirm the equipment review.</p>
  </>}
 </section>;
}
