import React from 'react';
import {bossTacticsView} from './bossTactics.js';
import './bossTactics.css';
const word=id=>id[0]+id.slice(1).toLowerCase();
export default function BossTacticsPanel({encounter,combat=null}){
 const view=bossTacticsView(encounter,combat);if(!view)return null;
 return <details className="bt-panel" aria-label="Boss tactics" data-phase={view.phase}>
  <summary>How to beat this boss{view.live&&view.phase!=='NORMAL'?' · '+word(view.phase)+' now':''}</summary>
  <h4>Special move: {view.name}</h4><p>{view.description}</p>
  <p><strong>When:</strong> every {view.period} rounds.{view.live&&!view.ended&&<span data-testid="boss-countdown"> Next one in {view.roundsUntilSignature} {view.roundsUntilSignature===1?'round':'rounds'}.</span>}</p>
  <p className="bt-note">Stunning or beating the boss first can stop the move.</p>
  <div className="bt-phases">{view.phases.map((phase,i)=><div key={phase.id} aria-current={view.live&&view.phase===phase.id?'step':undefined}><strong>{phase.label}</strong><span>{i===0?'At the start':'From '+phase.threshold+'% enemy Health down'}</span><small>{i===0?'Usual damage':'Normal attacks +'+Math.round(phase.normalAttack*100-100)+'% · special move +'+Math.round(phase.signatureAttack*100-100)+'%'}</small></div>)}</div>
  <p className="bt-note">The boss hits harder as its Health drops. Your defence can lower the damage you take.</p>
  <p><strong>What to do:</strong> {view.counterplay}</p>
  <p><strong>Bleed and Poison:</strong> {view.affinities.length?view.affinities.map(a=>a.status+' does '+Math.round(Math.abs(a.multiplier-1)*100)+'% '+(a.multiplier>1?'more':'less')+' damage').join(' · '):'Both do their usual damage.'}</p>
  <p className="bt-note">You can practise stage fights for free in Training Grounds.</p>
 </details>;
}
