import React from 'react';
import {Swords,Heart,Layers,Check,Shield} from 'lucide-react';
import {money} from './game.js';
import Portrait from './CreaturePortrait.jsx';
export default function PackPreview({pack}){
 if(!pack)return <p className="tg-note">Select a recruited pack to see its battle statistics.</p>;
 return <><div className="tg-pack-grid">{pack.initial.units.map(u=><article className="tg-unit" key={u.id}><Portrait id={u.speciesId} name={u.name} prime={u.prime}/><div><small>{u.position?.toUpperCase()} · {u.role}</small><h3>{u.name}</h3><span><Swords size={12}/>{money(u.attack)} ATK <Heart size={12}/>{money(u.max)} HP</span></div>{u.positionBonus&&<p>{u.positionBonus.label}</p>}{u.setBonus.sets.some(s=>s.count>=2)&&<p><Layers size={12}/>{u.setBonus.sets.filter(s=>s.count>=2).map(s=>s.name+' '+s.count+'/3').join(' · ')}</p>}</article>)}</div><div className="tg-synergies">{pack.initial.synergies.length?pack.initial.synergies.map(s=><span key={s.id} title={s.description}><Check size={13}/>{s.name}</span>):<span>No team synergy active</span>}{pack.initial.formationSynergy&&<span title={pack.initial.formationSynergy.description}><Shield size={13}/>{pack.initial.formationSynergy.name}</span>}</div><p className="tg-note">These are combat stats, not Sanctuary stats. Current equipment, growth, talents, camp upgrades and expedition ascension are included. No gear is moved.</p></>;
}
