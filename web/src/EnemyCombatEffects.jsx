import React from 'react';
import {enemyAffinity} from './enemyAffinities.js';

export default function EnemyCombatEffects({combat,encounter}){
 const affinity=enemyAffinity(encounter);
 const effects=Object.entries(combat.enemyStatuses??{}).map(([name,status])=>[name,status.rounds]);
 if(combat.vulnerableRounds>0)effects.push(['Vulnerable',combat.vulnerableRounds]);
 if(!affinity&&!effects.length)return null;
 return <div className="pb-rank-mechanic" aria-label="Enemy combat effects">
  {affinity&&<div>Weak to {affinity.weakness} (+50%) · Resists {affinity.resistance} (−50%)</div>}
  {effects.map(([name,rounds])=><div key={name}>{name} · {rounds} {rounds===1?'round':'rounds'} left</div>)}
 </div>;
}
