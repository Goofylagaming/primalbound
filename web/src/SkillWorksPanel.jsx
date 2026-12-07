import React,{useState} from 'react';
import {Fish,TreePine,CookingPot,Flame,Feather,Anvil,Lock,Check,Backpack,Square,Coins,Utensils,Wrench,Star} from 'lucide-react';
import * as actions from './skillWorks.js';
import {WORKS,WORKS_SKILLS,ITEMS,TOOL,TOOL_NAMES,worksPreview,actionMs,itemName,mealReadyIn,firekeepingPercent} from './skillWorks.js';
import {skillProgress,masteryProgress,SKILL_CAP} from './campSkills.js';
import {formatWait} from './outpostView.js';
import ActionDial from './ActionDial.jsx';

const icons={fishing:Fish,woodcraft:TreePine,cooking:CookingPot,firekeeping:Flame,fletching:Feather,smithing:Anvil};
const number=n=>Math.floor(n||0).toLocaleString('en-AU');
const list=table=>Object.entries(table||{}).map(([id,n])=>`${n} ${itemName(id)}`).join(' + ')||'Skill XP only';
function Bar({value,label}){return <div className="cs-bar" role="progressbar" aria-label={label} aria-valuenow={Math.round(Math.max(0,Math.min(100,value||0)))} aria-valuemin={0} aria-valuemax={100}><span style={{width:Math.max(0,Math.min(100,value||0))+'%'}}/></div>;}

/** M38 Skill Works: a second homestead crew for river, wood and workshop skills. */
export default function SkillWorksPanel({save,now,apply}){
 const run=(name,args,message)=>{const t=Date.now();apply(s=>actions[name](s,...args,t),message);};
 const onStart=id=>run("startWorks",[id],()=>"Works crew assigned.");
 const onCollect=()=>run("collectWorks",[],r=>`Collected ${r.preview.cycles} actions · +${r.preview.xp} skill XP.`+(r.preview.stalled?" The crew ran out of materials and is resting.":""));
 const onStop=()=>run("stopWorks",[],()=>"Works crew resting. Finished actions were collected.");
 const onSell=(id,n)=>run("sellItem",[id,n],r=>`Sold for ${r.gained} Bones.`);
 const onTool=id=>run("buyTool",[id],()=>"Skill tool ready.");
 const onToolAuto=(id,on)=>run("setToolAuto",[id,on],()=>on?"Skill tool will restock automatically.":"Automatic restock off.");
 const onEat=id=>run("eatMeal",[id],r=>`Meal eaten: +${r.gained} stamina.`);
 const preview=worksPreview(save,now),works=preview.works;
 const [skillId,setSkillId]=useState(preview.activity?.skill||'fishing');
 const skill=WORKS_SKILLS.find(s=>s.id===skillId),Icon=icons[skill.id];
 const progress=skillProgress(works.skills[skill.id]),mastery=masteryProgress(works.skills[skill.id]);
 const tool=works.tools[skill.id]||{charges:0,auto:false};
 const stock=Object.entries(works.items).filter(([,n])=>n>0);
 const mealWait=mealReadyIn(save,now);
 const active=preview.activity;
 return <section className="sw-works" aria-label="Skill works">
  <div className="cs-active-strip"><span className="cs-live-dot"/><div><strong>{active?active.name:'Works crew resting'}</strong><small>{active?`${WORKS_SKILLS.find(s=>s.id===active.skill).name} · runs offline alongside gathering`:'Pick an activity below to put the crew to work.'}</small></div><span className="cs-pending">{preview.cycles?`${number(preview.cycles)} actions · +${number(preview.xp)} XP ready`:preview.stalled?'Out of materials':active?'Next in '+formatWait(preview.nextMs):''}</span><button className="op-button op-button-primary" disabled={!preview.cycles&&!preview.stalled} onClick={onCollect}><Backpack size={15}/>Collect</button>{active&&<button className="op-button" onClick={onStop}><Square size={14}/>Stop</button>}</div>
  <div className="cs-workspace">
   <nav className="cs-skill-nav" aria-label="Works skills">{WORKS_SKILLS.map(s=>{const I=icons[s.id],p=skillProgress(works.skills[s.id]);return <button key={s.id} className={s.id===skill.id?'is-selected':''} aria-pressed={s.id===skill.id} onClick={()=>setSkillId(s.id)} aria-label={s.name}><span className="cs-skill-icon"><I size={21}/></span><span className="cs-skill-label"><strong>{s.name}</strong><small>LEVEL {p.level}{active?.skill===s.id&&<b>WORKING</b>}</small><Bar value={p.percent} label={`${s.name} level progress`}/></span></button>;})}</nav>
   <div className="cs-workbench">
    <div className="cs-section-title"><span className="cs-large-icon"><Icon size={26}/></span><div><span className="op-kicker">{skill.kind==='gather'?'GATHERING SKILL':'WORKSHOP SKILL'}</span><h2>{skill.name}</h2><p>{skill.id==='firekeeping'?`Burn logs for XP. Each 5 levels makes every workshop action 1% faster (now ${firekeepingPercent(works)}%).`:skill.kind==='gather'?`Gather ${skill.resource.toLowerCase()} for the workshop. Mastery adds ${mastery.gatherPercent}% yield.`:`Turns materials into ${skill.resource.toLowerCase()}. Mastery saves ${mastery.craftPercent}% time.`}</p></div><div className="wk-skill-xp"><strong>Level {progress.level} / {SKILL_CAP}</strong><span>{number(progress.xp)} XP{progress.level<SKILL_CAP?` · ${number(progress.remaining)} to next level`:' · Maximum level'} · {mastery.name}</span><Bar value={progress.percent} label={`${skill.name} experience`}/></div></div>
    <div className="cs-locations" aria-label={`${skill.name} activities`}>{WORKS.filter(w=>w.skill===skill.id).map(w=>{const locked=progress.level<w.level,running=active?.id===w.id;return <button key={w.id} className={(running?'is-selected ':'')+(locked?'is-locked':'')} disabled={locked||running} onClick={()=>onStart(w.id)}><span>{locked?<Lock size={16}/>:running?<Check size={16}/>:<Star size={14}/>}</span><div><strong>{w.name}</strong><small>Level {w.level} · {(actionMs(works,w)/1000).toFixed(0)}s · {w.input?list(w.input)+' → ':''}{list(w.output)} · {w.xp} XP</small></div>{running?<b>ACTIVE</b>:locked?<b>LOCKED</b>:<b>START</b>}</button>;})}</div>
    {active&&<aside className="cs-panel" aria-label="Active works"><ActionDial value={preview.cyclePercent} label="Works action progress" Icon={icons[active.skill]}/><p>{list(preview.produced)} ready · +{number(preview.xp)} XP</p></aside>}
    <section className="cs-panel" aria-label="Skill tool"><div className="cs-panel-heading"><Wrench size={17}/><h3>{TOOL_NAMES[skill.id]}</h3></div><p>+1 {skill.id==='firekeeping'?'XP bonus action':'output'} per action and +{TOOL.xpPercent}% XP for {number(TOOL.charges)} actions. Needs {skill.name} {TOOL.level}. Costs {TOOL.cost} Bones.</p><p><strong>{number(tool.charges)}</strong> charges left</p><button className="op-button" disabled={tool.charges>0||progress.level<TOOL.level||save.bones<TOOL.cost} onClick={()=>onTool(skill.id)}><Coins size={14}/>Buy for {TOOL.cost} Bones</button><label className="sw-auto"><input type="checkbox" checked={tool.auto} onChange={e=>onToolAuto(skill.id,e.target.checked)}/> Restock automatically when empty</label></section>
   </div>
  </div>
  <section className="cs-panel" aria-label="Works stockpile"><div className="cs-panel-heading"><Backpack size={17}/><h3>Works stockpile</h3></div>{stock.length?<ul className="sw-stock">{stock.map(([id,n])=><li key={id}><span>{number(n)} × {ITEMS[id].name}</span>{ITEMS[id].meal&&<button className="op-button" disabled={mealWait>0} onClick={()=>onEat(id)}><Utensils size={13}/>{mealWait>0?formatWait(mealWait):`Eat · +${ITEMS[id].meal} stamina`}</button>}<button className="op-button" onClick={()=>onSell(id,1)}>Sell 1 · {ITEMS[id].sell}</button><button className="op-button" onClick={()=>onSell(id,n)}>Sell all · {number(ITEMS[id].sell*n)}</button></li>)}</ul>:<p>Nothing stored yet. Fishing and Woodcraft feed the workshop skills; Smithing and Fletching also use camp Stone, and the best meals use Herbs.</p>}<small>Camp Stone {number(save.idle?.stones)} · Herbs {number(save.idle?.herbs)} · Bones {number(save.bones)}</small></section>
 </section>;
}
