import React from 'react';
import {Layers} from 'lucide-react';
import {setsForBoss} from './equipmentSets.js';
import './equipmentSets.css';
export function EncounterSetLoot({encounter}){
 const sets=setsForBoss(encounter.mutation?.id);
 if(!sets.length)return null;
 return <div className="es-encounter-loot"><strong><Layers size={14}/> TARGETED SET LOOT</strong><p>Every win: 1 Tier {encounter.tier} {sets.map(s=>s.name).join(' or ')} piece.</p><small>{sets.length===1?'Each slot has a 1 in 3 chance.':'Each set has a 1 in 2 chance; each slot a 1 in 3 chance within it.'} Cleared-stage sweeps use the same drops. First-clear artifact and DNA rewards remain separate.</small></div>;
}
