import React,{useState} from 'react';
import {Compass,Sprout,Pickaxe,Egg,X} from 'lucide-react';
import {nextStep} from './nextStep.js';
import './nextStepCard.css';

const HIDE_KEY='primalbound-next-step-hidden';
const icons={Compass,Sprout,Pickaxe,Egg};

export default function NextStepCard({save,onNavigate}){
 const [hidden,setHidden]=useState(()=>{try{return localStorage.getItem(HIDE_KEY)==='yes';}catch{return false;}});
 const step=hidden?null:nextStep(save);
 if(!step)return null;
 const Icon=icons[step.icon];
 const hide=()=>{setHidden(true);try{localStorage.setItem(HIDE_KEY,'yes');}catch{/* hiding still works for this visit */}};
 return <section className="op-panel ns-card" aria-label="Your next step">
  <span className="ns-icon" aria-hidden="true"><Icon size={22}/></span>
  <div className="ns-copy"><span className="op-kicker">YOUR NEXT STEP</span><h2>{step.title}</h2><p>{step.body}</p></div>
  <button type="button" className="op-button op-button-primary" onClick={()=>onNavigate(step.to)}>{step.action}</button>
  <button type="button" className="ns-hide" aria-label="Hide next step suggestions" title="Hide suggestions" onClick={hide}><X size={16}/></button>
 </section>;
}
