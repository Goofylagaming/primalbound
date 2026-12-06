import React from 'react';
import {biomeHazard} from './biomeAdaptation.js';
import './expeditionRouteChoices.css';
const kits={ration:'ration kit',survey:'survey kit',field:'full field kit'};
export default function BiomeAdaptationCard({terms,frozen=false}){
 const hazard=biomeHazard(terms?.biomeId);if(!hazard)return null;
 return <section className="erc-panel" aria-label={frozen?'Frozen biome adaptation':'Biome adaptation preview'}>
  <h3>{hazard.name}{frozen?' · frozen at dispatch':''}</h3>
  <p>Hazard threat: +{hazard.threatPercent}%. Bring a {hazard.counterRole} and the {kits[hazard.counterKit]} to reduce it by four percentage points each.</p>
  <p><strong>{terms.roleCounter?'✓':'○'} {hazard.counterRole} counter</strong> · <strong>{terms.kitCounter?'✓':'○'} {kits[hazard.counterKit]} counter</strong></p>
  <p><strong>Applied biome threat: +{terms.threatPercent}%</strong> · route Bones modifier: +{hazard.rewardPercent}% · additional dispatch cost: {hazard.herbs} Herbs / {hazard.stones} Stone.</p>
  <p>Operation type and the full field kit’s existing 6% threat reduction apply separately. The encounter preview shows the final threat. {frozen?'Later crew, kit or research changes do not recalculate this expedition.':'This condition is optional; ordinary routes keep their existing rules.'}</p>
 </section>;
}
