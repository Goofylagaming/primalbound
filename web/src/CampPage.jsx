import OfflineActivityReport from "./OfflineActivityReport.jsx";
import OutpostFacilitiesPanel from "./OutpostFacilitiesPanel.jsx";
import WorkshopRecipeBook from "./WorkshopRecipeBook.jsx";
import CraftingQueuePanel from "./CraftingQueuePanel.jsx";
import HomesteadPlotsPanel from "./HomesteadPlotsPanel.jsx";
import ActivityTabStrip from "./activityTabStrip.jsx";
import {HOMESTEAD_PAINTINGS,heroPainting} from "./homesteadArt.js";
import SkillWorksPanel from "./SkillWorksPanel.jsx";
import React,{useState} from 'react';
import {Footprints,PawPrint,Bone,Leaf,Pickaxe,Hammer,ArrowRight,Lock,Clock3,Check,FlaskConical,Backpack,Mountain,Coins,ChevronRight,Shield,Star,Info,X} from 'lucide-react';
import {SKILLS,ACTIVITIES,SKILL_CAP,MASTERY,normalizeCampSkills,skillProgress,masteryProgress,gatheringPreview,xpForLevel} from './campSkills.js';
import {RECIPES,normalizeWorkshop} from './craftingState.js';
import {brewReadyIn,BREW_AMOUNT} from './staminaRecovery.js';
import {settleStamina} from './progressionState.js';
import {formatWait} from './outpostView.js';
import './campSkills.css';
import './workbench.css';
import './homesteadStudio.css';
import ActionDial from './ActionDial.jsx';
import {CAMP_TEXT} from './campText.js';
import FieldSkillPanel from './FieldSkillPanel.jsx';
const icons={fossils:Bone,forage:Leaf,stone:Pickaxe,crafting:Hammer,tracking:Footprints,beastcraft:PawPrint};
const number=n=>Math.floor(n||0).toLocaleString('en-AU');
function Bar({value,label}){return <div className="cs-bar" role="progressbar" aria-label={label} aria-valuenow={Math.round(Math.max(0,Math.min(100,value||0)))} aria-valuemin={0} aria-valuemax={100}><span style={{width:Math.max(0,Math.min(100,value||0))+'%'}}/></div>;}
function SkillDetails({skill,state}){
 const progress=skillProgress(state.skills[skill]),mastery=masteryProgress(state.skills[skill]);
 return <aside className="cs-details"><section className="cs-panel"><div className="cs-panel-heading"><Star size={17}/><h3>Skill progression</h3></div><div className="cs-level-number">{progress.level}<span>/ {SKILL_CAP}</span></div><Bar value={progress.percent} label="Skill level progress"/><p>{progress.level===SKILL_CAP?'Maximum skill level':`${number(progress.remaining)} XP to level ${progress.level+1}`}</p><dl><div><dt>Experience</dt><dd>{number(progress.xp)}</dd></div><div><dt>Completed actions</dt><dd>{number(progress.actions)}</dd></div></dl></section><section className="cs-panel cs-mastery"><div className="cs-panel-heading"><Shield size={17}/><h3>Action mastery</h3></div><strong className="cs-mastery-name">{mastery.name}</strong><p>{skill==='crafting'?`${mastery.craftPercent}% shorter crafting time`:`${mastery.gatherPercent}% extra gathering yield`}</p><div className="cs-milestones">{MASTERY.map((m,i)=><div key={m.actions} className={mastery.rank>i?'is-complete':''}>{mastery.rank>i?<Check size={15}/>:<Lock size={14}/>}<span><b>{m.name}</b><small>{number(m.actions)} actions</small></span><em>{skill==='crafting'?'-'+m.craftPercent+'% time':'+'+m.gatherPercent+'% yield'}</em></div>)}</div><small>Mastery comes from completed actions, not button clicks. {skill==='crafting'?'Order duration is fixed when you start.':'Fractional bonuses carry into later cycles.'}</small></section></aside>;
}
export default function CampPage({save,now,view="skills",onView,onBuild,onSelect,onCollect,onCollectAway,collectBlocked=false,onQueue,onGoal,onClaim,onCancel,onTonic,onNavigate,onWorks}){
 const state=normalizeCampSkills(save.campSkills),gather=gatheringPreview(save,now),work=normalizeWorkshop(save.workshop);
 const deepRecipe=view.startsWith("crafting:")?view.slice(9):null;
 const [skill,setSkill]=useState(deepRecipe?"crafting":work.goal||work.job?"crafting":save.idle.job),[nodeId,setNodeId]=useState(null),[recipeId,setRecipeId]=useState(deepRecipe||work.goal?.recipeId||'field-tonic'),[quantity,setQuantity]=useState(work.goal?.quantity||1),[cancelId,setCancelId]=useState(null);
 const selectedSkill=SKILLS.find(s=>s.id===skill)||SKILLS[0],Icon=icons[selectedSkill.id];
 const levels=SKILLS.reduce((n,s)=>n+skillProgress(state.skills[s.id]).level,0);
 const choices=ACTIVITIES.filter(a=>a.skill===selectedSkill.id),activity=choices.find(a=>a.id===nodeId)||choices.find(a=>a.id===state.nodes[selectedSkill.id])||choices[0];
 const progress=skillProgress(state.skills[selectedSkill.id]);
 const studioTab=["works","plots","facilities","offline","storehouse"].includes(view)?view:"skills";
 const painting=heroPainting(selectedSkill.id);
 const recipe=RECIPES.find(r=>r.id===recipeId)||RECIPES[0];
 const energy=settleStamina(save.stamina,now),cooldown=brewReadyIn(save,now),awayCap=(12+2*Math.min(6,(save.stage/1000|0)))+' hours';
 const tonicDisabled=!work.tonics||energy.value>=100||cooldown>0;
 function chooseSkill(id){setSkill(id);setNodeId(null);}
 function openPlot(plot){setSkill(plot.skill);setNodeId(plot.activity.id);onView("skills");}
 return <div className="cs-page wk-page">
  <div className="cs-heading"><div><span className="op-kicker">THE HOMESTEAD · FIELDWORK & WORKSHOP</span><h1>Build a stronger homestead.</h1><p>Assign one field worker to a resource plot, master skills, craft upgrades and prepare the next expedition.</p></div><div className="cs-total"><Star size={18}/><strong>{levels}<small> / {SKILLS.length*SKILL_CAP}</small></strong><span>TOTAL SKILL LEVEL</span></div></div>
  <div className="cs-active-strip"><span className="cs-live-dot"/><div><strong>{gather.activity.name}</strong><small>Gathering continues while crafting · up to {awayCap} offline</small></div><span className="cs-pending">{gather.cycles?`${number(gather.cycles)} cycles · +${number(gather.xp)} XP ready`:'Next cycle in '+formatWait(gather.nextMs)}</span><button className="op-button op-button-primary" disabled={!gather.cycles} onClick={onCollect}><Backpack size={15}/>Collect</button></div>

  <ActivityTabStrip label="Homestead workspace" tabs={HOMESTEAD_TABS} value={studioTab} onChange={onView}/>
  {view==="works"?<SkillWorksPanel save={save} now={now} apply={onWorks}/>:view==="storehouse"?<Storehouse save={save} onNavigate={onNavigate||(()=>{})}/>:view==="offline"?<OfflineActivityReport save={save} now={now} gathering={gather} onCollect={onCollectAway||onCollect} collectBlocked={collectBlocked}/>:view==="facilities"?<OutpostFacilitiesPanel save={save} onBuild={onBuild} onSkill={id=>{setSkill(id);setNodeId(null);onView("skills");}}/>:view==="plots"?<HomesteadPlotsPanel save={save} now={now} gathering={gather} onOpenPlot={openPlot} onAssignPlot={plot=>onSelect(plot.activity.id)} onCollect={onCollect}/>:<>
  {work.goal&&<section className="wp-goal" aria-label="Tracked crafting goal"><Hammer size={22}/><div><small>TRACKED CRAFTING GOAL</small><strong>{work.goal.quantity} × {RECIPES.find(r=>r.id===work.goal.recipeId).name}</strong><p>A saved plan, not an order. No materials reserved or spent automatically.</p></div><button type="button" className="op-button" onClick={()=>{setSkill('crafting');setRecipeId(work.goal.recipeId);setQuantity(work.goal.quantity);}}>Show tracked recipe</button><button type="button" className="wp-clear" onClick={()=>onGoal(null,1)}>Clear goal</button></section>}
  <div className="cs-workspace">
   <nav className="cs-skill-nav" aria-label="Homestead skills">{SKILLS.map(s=>{const I=icons[s.id],p=skillProgress(state.skills[s.id]),active=s.id===save.idle.job;return <button key={s.id} className={selectedSkill.id===s.id?'is-selected':''} aria-pressed={selectedSkill.id===s.id} onClick={()=>chooseSkill(s.id)} aria-label={s.name}><span className="cs-skill-icon"><I size={21}/></span><span className="cs-skill-label"><strong>{s.name}</strong><small>LEVEL {p.level}{active&&<b>GATHERING</b>}</small><Bar value={p.percent} label={`${s.name} level progress`}/></span><ChevronRight size={14}/></button>})}<p><Info size={14}/>Viewing a skill does not switch your active gathering location.</p></nav>
   <div className="cs-workbench">
    <div className="cs-section-title"><span className="cs-large-icon"><Icon size={26}/></span><div><span className="op-kicker">{selectedSkill.id==='crafting'?'OUTPOST WORKSHOP':selectedSkill.kind==='field'?'FIELD SKILL':'GATHERING SKILL'}</span><h2>{selectedSkill.name}</h2><p>{CAMP_TEXT[selectedSkill.id]}</p></div><div className="wk-skill-xp"><strong>Level {progress.level} / {SKILL_CAP}</strong><span>{number(progress.xp)} XP{progress.level<SKILL_CAP?` · ${number(progress.remaining)} to next level`:" · Maximum level"}</span><Bar value={progress.percent} label={`${selectedSkill.name} experience`}/></div></div>
    {selectedSkill.kind==='field'?<FieldSkillPanel skill={selectedSkill} progress={progress} save={save}/>:selectedSkill.id!=='crafting'?<div className="wk-gathering-layout">
     <div className="cs-locations hs-action-rows" aria-label="Gathering actions">{choices.map(a=>{const locked=progress.level<a.level,active=gather.activity.id===a.id;return <button className={(activity.id===a.id?'is-selected ':'')+(locked?'is-locked':'')} key={a.id} aria-pressed={activity.id===a.id} onClick={()=>setNodeId(a.id)}><span>{locked?<Lock size={16}/>:active?<Check size={16}/>:<MapMarker/>}</span><div><strong>{a.name}</strong><small>Level {a.level} · {a.amount} {selectedSkill.resource} / {a.ms/60000} min</small></div>{active?<b>ACTIVE</b>:locked?<b>LOCKED</b>:null}</button>})}</div>
     <section className="cs-panel cs-gather-detail"><div className="hs-hero"><img src={painting.src} alt={`Approved Stone and Wild painting, ${painting.title}`}/><div><span className="op-kicker">{gather.activity.id===activity.id?'TEAM ASSIGNED':'LOCATION PREVIEW'}</span><h3>{activity.name}</h3><p>{CAMP_TEXT[activity.id]}</p><div className="hs-studies">{HOMESTEAD_PAINTINGS.map(item=><img key={item.id} className={item.id===painting.id?'is-selected':''} src={item.src} alt="" />)}</div></div></div><div className="cs-output-grid"><div><strong>{activity.amount}</strong><span>{selectedSkill.resource} / action</span></div><div><strong>{activity.xp}</strong><span>Skill XP / action</span></div><div><strong>{activity.ms/60000} min</strong><span>Action time</span></div></div><p className="cs-subtle">Mastery adds {masteryProgress(state.skills[selectedSkill.id]).gatherPercent}% to this location’s output.</p><button className="op-button op-button-primary cs-wide" disabled={progress.level<activity.level||gather.activity.id===activity.id} onClick={()=>onSelect(activity.id)}>{gather.activity.id===activity.id?'Team already assigned':progress.level<activity.level?<><Lock size={16}/>Requires level {activity.level}</>:<>Assign gathering team<ArrowRight size={16}/></>}</button><p className="cs-footnote">Switching collects completed cycles and stores the unfinished cycle at each location. XP starts from this update; existing supplies are preserved.</p></section>
     <aside className="wk-gathering-active cs-panel" aria-label="Active gathering"><div className="wk-column-label">GATHERING NOW</div><h3>{gather.activity.name}</h3><ActionDial value={gather.cyclePercent} label="Active gathering cycle" Icon={icons[gather.activity.skill]}/><strong>{gather.capReached?awayCap+' storage cap':formatWait(gather.nextMs)+' to next yield'}</strong><p>{number(gather.reward[gather.activity.resource])} {SKILLS.find(s=>s.id===gather.activity.skill).resource} ready · +{number(gather.xp)} XP</p><Bar value={gather.cyclePercent} label="Gathering action progress"/><button className="op-button op-button-primary" disabled={!gather.cycles} onClick={onCollect}><Backpack size={16}/>Collect supplies &amp; XP</button><small>One worker · collects completed actions only. Up to {awayCap} are stored; collect to resume at the cap.</small></aside>
    </div>:<>
     <WorkshopRecipeBook focusRecipe={deepRecipe} save={save} now={now} recipeId={recipe.id} quantity={quantity} onRecipe={setRecipeId} onQuantity={setQuantity} onQueue={onQueue} onGoal={onGoal} onCollect={onCollect} onSource={a=>{setSkill(a.skill);setNodeId(a.id);}}>
     <CraftingQueuePanel save={save} now={now} onClaim={onClaim} onCancel={onCancel}/>
     <section className="cs-panel cs-tonic-stock"><FlaskConical size={25}/><div><strong>{work.tonics} stored field tonic{work.tonics===1?'':'s'}</strong><small>+{BREW_AMOUNT} stamina · shared 30-minute tonic cooldown</small></div><button className="op-button" onClick={onTonic} disabled={tonicDisabled}>{energy.value>=100?'Stamina full':cooldown>0?formatWait(cooldown):'Use tonic'}</button></section>
     </WorkshopRecipeBook>
     <div className="cs-existing-upgrades"><span>Razor Claws <b>Tier {save.idle.claws}</b></span><span>Scale Guard <b>Tier {save.idle.guard}</b></span><small>Your previous camp upgrades remain active.</small></div>
    </>}
   </div>
   {selectedSkill.kind!=='field'&&<details className="wk-skill-details"><summary>Skill progression &amp; mastery bonuses</summary><SkillDetails skill={selectedSkill.id} state={state}/></details>}
  </div>
  </>}
  <p className="cs-trust-note"><Info size={13}/>Progress is calculated on this device and synced by cloud accounts. This update does not introduce server-verified multiplayer rewards.</p>
 </div>;
}
function MapMarker(){return <span className="cs-node-dot"/>;}
const HOMESTEAD_TABS=[{id:'skills',label:'Skills & Workshop'},{id:'works',label:'Skill works'},{id:'plots',label:'Homestead plots'},{id:'facilities',label:'Outpost facilities'},{id:'offline',label:'Offline activity'},{id:'storehouse',label:'Storehouse'}];
function Storehouse({save,onNavigate}){
 const rows=[['Bones',save.bones,'resources:bones'],['Herbs',save.idle.herbs,'resources:herbs'],['Stone',save.idle.stones,'resources:stones'],['Prime Essence',save.essence,'resources:essence'],['Shards',save.shards||0,'resources:shards']];
 return <section className="hs-storehouse" aria-label="Storehouse"><p>Supplies already in this save. Opening one shows the Resource Guide and does not collect or spend anything.</p>{rows.map(([label,amount,target])=><button type="button" key={label} onClick={()=>onNavigate(target)}><span>{label}</span><strong>{number(amount)}</strong></button>)}</section>;
}
