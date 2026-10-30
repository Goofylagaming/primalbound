import React,{useState} from 'react';
import {TRAINING_TARGETS,trainingPlan} from './trainingPlanner.js';
import {growthPercent,primeGrowthPercent,MAX_GROWTH} from './growth.js';
import {money} from './game.js';
import './trainingPlanner.css';
export default function TrainingPlanner({save,dino}){
 const [chosen,setChosen]=useState(null),current=growthPercent(dino)+primeGrowthPercent(dino),targets=TRAINING_TARGETS.filter(t=>t>current),target=targets.includes(chosen)?chosen:targets[0];
 if(!targets.length)return <section className="tp-panel" aria-label="Training planner"><h3>Training complete</h3><p>This companion has reached the existing 200% total Growth cap.</p></section>;
 const plan=trainingPlan(save,dino.id,target);if(!plan.ok)return <p role="status">{plan.reason}</p>;
 return <section className="tp-panel" aria-label="Training planner"><h3>Plan your next milestone</h3><p>See the full remaining cost for this companion. Planning spends nothing and reserves no resources.</p><label>Training target<select aria-label="Training target" value={target} onChange={e=>setChosen(Number(e.target.value))}>{targets.map(t=><option value={t} key={t}>{t}% {t<=MAX_GROWTH?'natural Growth':'total Growth · Prime tier'}</option>)}</select></label>
 <dl><div><dt>Natural training</dt><dd>{money(plan.naturalBones)} Bones</dd></div>{plan.primeTo>0&&<div><dt>Prime training</dt><dd>{money(plan.primeBones)} Bones</dd></div>}<div><dt>Total remaining</dt><dd>{money(plan.bones)} Bones{plan.essence>0&&' + '+plan.essence+' Prime Essence'}</dd></div></dl>
 <p role="status">{plan.bonesShortfall?money(plan.bonesShortfall)+' more Bones needed.':'Bone budget covered.'}{plan.essenceShortfall>0&&' '+plan.essenceShortfall+' more Prime Essence needed.'}</p>
 {plan.gates.length>0?<div className="tp-gates"><b>Future goal · requirements remain</b><ul>{plan.gates.map(g=><li key={g}>{g}</li>)}</ul></div>:<p>Training requirements unlocked. Use the existing +1% / +10% controls when ready.</p>}
 {plan.milestones.length>0&&<details><summary>Natural milestones on this plan ({plan.milestones.length})</summary><ul>{plan.milestones.map(m=><li key={m.at}>{m.at}% · {m.name} — {m.description}</li>)}</ul></details>}
 <small>Costs include every intermediate level. Future Prime goals include remaining natural training and awakening if needed. Gear, talents and other upgrades are separate. This is a budget, not an earning-time estimate or a training order.</small></section>;
}
