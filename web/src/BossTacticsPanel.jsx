import React from 'react';
import {bossTacticsView} from './bossTactics.js';
import './bossTactics.css';
export default function BossTacticsPanel({encounter,combat=null}){
 const view=bossTacticsView(encounter,combat);if(!view)return null;
 return <details className="bt-panel" aria-label="Boss tactics" data-phase={view.phase}>
  <summary>Boss tactics &amp; phase plan{view.live?' · '+view.phase:''}</summary>
  <h4>{view.name}</h4><p>{view.description}</p>
  <p><strong>Signature schedule:</strong> every {view.period} rounds.{view.live&&!view.ended&&<span data-testid="boss-countdown"> Next scheduled strike in {view.roundsUntilSignature} {view.roundsUntilSignature===1?'round':'rounds'}.</span>}</p>
  <p className="bt-note">This is the attack schedule, not a guaranteed hit. Stuns or defeating the enemy can prevent a scheduled strike.</p>
  <div className="bt-phases">{view.phases.map((phase,i)=><div key={phase.id} aria-current={view.live&&view.phase===phase.id?'step':undefined}><strong>{phase.label}</strong><span>{i===0?'Opening phase':'At or below '+phase.threshold+'% enemy Health'}</span><small>Regular attack ×{phase.normalAttack.toFixed(2)} · signature ×{phase.signatureAttack.toFixed(2)}</small></div>)}</div>
  <p className="bt-note">Phase multipliers are before target mitigation and other encounter effects; they are not final damage predictions.</p>
  <p><strong>Preparation:</strong> {view.counterplay}</p>
  <p><strong>Status affinities:</strong> {view.affinities.length?view.affinities.map(a=>a.status+' ×'+a.multiplier.toFixed(2)).join(' · '):'No special Bleed or Poison affinity.'}</p>
  <p className="bt-note">Campaign encounters can be practised free in Training Grounds. Opening this briefing starts no battle and spends nothing.</p>
 </details>;
}
