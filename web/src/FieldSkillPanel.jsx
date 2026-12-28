import React from 'react';
import {Footprints,PawPrint} from 'lucide-react';
import {perkPercent} from './fieldSkills.js';

const COPY={
 tracking:{icon:Footprints,perk:'extra Bones from campaign victories',earn:'+30 XP for every campaign victory, +60 XP for the first clear of a new stage.',where:'Win battles in the Expedition.'},
 beastcraft:{icon:PawPrint,perk:'of growth Bones refunded',earn:'+10 XP for every growth level you buy.',where:'Raise companions on the Growth page.'}
};
export default function FieldSkillPanel({skill,progress}){
 const copy=COPY[skill.id],Icon=copy.icon,now=perkPercent(progress.level),next=progress.level<99?(now+1)*10:null;
 return <div className="wk-gathering-layout"><section className="cs-panel cs-gather-detail"><div className="cs-location-art"><Icon size={52}/><div><span className="op-kicker">HOW YOU GAIN EXPERIENCE</span><h3>{copy.where}</h3><p>{copy.earn} Each 10 levels adds 1%.</p></div></div>
  <div className="cs-output-grid"><div><strong>{now}%</strong><span>{copy.perk}</span></div><div><strong>{next?'Level '+next:'Maxed'}</strong><span>{next?'next +1% bonus':'full bonus reached'}</span></div></div>
  <p className="cs-footnote">This skill grows from play you already do. It never needs a worker assigned and never changes your gathering.</p></section></div>;
}
