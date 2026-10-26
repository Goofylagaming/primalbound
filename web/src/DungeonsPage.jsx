import React,{useEffect,useRef} from "react";
import {Layers,Swords,Flame,Crown,Coins,Zap,Dna,ChevronRight,CheckCircle2,Trophy,Heart} from "lucide-react";
import {EXPEDITION_TIERS,money,speciesForDino} from "./game.js";
import {DUNGEONS,dungeonFloors} from "./dungeonCatalog.js";
import {STAMINA_REGEN_MS} from "./progression.js";
import {missionAwayIds} from "./sanctuaryMissions.js";
import {gearDefinition} from "./equipmentCatalog.js";
import "./dungeons.css";

export default function DungeonsPage({save,packPower,stamina,onEnter,onStartFloor,onCollect,battleActive,onPractice}){
 const active=save.dungeons?.active,report=save.dungeons?.lastResult,runRef=useRef(null);
 useEffect(()=>{runRef.current?.scrollIntoView({block:"start",behavior:"smooth"});},[active?.id,report?.runId]);
 const crewAway=active?.crew.some(id=>missionAwayIds(save).has(id))||false;
 const tiers=[...new Set(DUNGEONS.map(d=>d.tier))].map(id=>({tier:EXPEDITION_TIERS.find(t=>t.id===id),dungeons:DUNGEONS.filter(d=>d.tier===id)}));
 const renderDungeon=d=>{const floors=dungeonFloors(d),unlocked=save.stage>=d.minStage,clears=save.dungeons?.clears?.[d.id]||0,best=save.dungeons?.best?.[d.id]||0;return <article className={"dungeon-card panel "+d.gradient} key={d.id}>
  <header><div className="dungeon-icon">{d.icon}</div><div><span>{unlocked?"FIVE PLAYABLE FLOORS":"LOCKED · STAGE "+d.minStage}</span><h2>{d.name}</h2><p>{d.subtitle}</p></div></header>
  <div className="dungeon-flags"><span><CheckCircle2 size={14}/>{clears} clears</span><span><Layers size={14}/>Best floor {best}/5</span><span><Flame size={14}/>{d.stamina} stamina</span></div>
  <div className="dungeon-floors">{floors.map(f=><div key={f.floor} className={f.boss?"floor-boss":""}><span>{f.boss?<Crown size={15}/>:<Swords size={15}/>} FLOOR {f.floor}</span><b>{money(f.threat)} THREAT</b></div>)}</div>
  <div className="dungeon-rewards"><b>FULL CLEAR REWARDS</b><span><Coins size={15}/>{money(d.bones)} Bones</span><span><Zap size={15}/>{d.essence} Prime</span><span><Dna size={15}/>{d.shards} Shards {clears===0?"+ first-clear bonus":""}</span><small>{d.tier>=2?`One Tier ${d.tier} Legendary gear item`:"One gear item from cleared stages"}</small></div>
  <button className="primary" disabled={!unlocked||stamina.value<d.stamina||!packPower||Boolean(active)||battleActive} onClick={()=>onEnter(d.id)}>{active?"FINISH CURRENT DUNGEON":!unlocked?"UNLOCK AT STAGE "+d.minStage:stamina.value<d.stamina?"NOT ENOUGH STAMINA":"PREPARE DUNGEON · "+d.stamina+" STAMINA"}<ChevronRight size={16}/></button>
  <button className="dungeon-practice-link" onClick={()=>onPractice(d.id)}>PRACTISE FREE · COMPARE PACKS<ChevronRight size={16}/></button>
 </article>};
 return <div className="endgame">
  <div className="page-title"><span>ANCIENT DUNGEONS · W33.0</span><h1>FIVE FLOORS. ONE EXPEDITION.</h1><p>Fight each floor with a frozen crew and loadout. Surviving companions recover 20% maximum Health between floors; downed companions stay down until the run ends.</p></div>
  <div className="dungeon-overview"><div><Layers size={23}/><strong>30 DUNGEONS</strong><small>5 actual battles each</small></div><div><Swords size={23}/><strong>{money(packPower)} POWER</strong><small>Current active party</small></div><div><Flame size={23}/><strong>{stamina.value}/100 STAMINA</strong><small>1 / {STAMINA_REGEN_MS/60000} min · entry paid once</small></div><div><Crown size={23}/><strong>{money(save.shards||0)} SHARDS</strong><small>Full-clear reward</small></div></div>
  {active&&<section className="panel dungeon-run" ref={runRef} aria-label="Current dungeon run">
   <div className="dungeon-run-heading"><div><small>{active.status.toUpperCase()} · {active.cleared}/5 FLOORS CLEARED</small><h2>{active.dungeonName}</h2><p>{crewAway?"A crew member is away on a Sanctuary Mission. Collect or recall the mission before continuing this dungeon.":active.status==="ready"?"The guardian has fallen. Collect your full rewards and frozen gear.":active.status==="failed"?"The crew withdrew. You can collect consolation Bones for cleared floors.":active.status==="interrupted"?"The last fight was interrupted by a reload. Retreat to collect Bones from cleared floors.":"Continue when ready. Changing your active party or equipment does not change this expedition crew."}</p></div><span><Flame size={16}/> ENTRY ALREADY PAID</span></div>
   <div className="dungeon-run-floors">{active.encounters.map((e,i)=><div key={i} className={i<active.cleared?"done":i===active.cleared?"current":""}><small>FLOOR {i+1}</small><strong>{e.enemy}</strong><span>{i<active.cleared?"CLEARED":i===4?"ANCIENT GUARDIAN":i===2?"ELITE SENTINEL":"ENCOUNTER"}</span></div>)}</div>
   <div className="dungeon-crew-health">{active.snapshot.party.map(d=>{const h=active.health?.find(x=>x.id===d.id);return <div key={d.id}><Heart size={15}/><b>{d.name||speciesForDino(d)?.name||d.id}</b><span>{h?(h.hp>0?`${money(h.hp)}/${money(h.max)} HP`:"DOWNED"):"READY · FULL HEALTH"}</span></div>})}</div>
   <div className="dungeon-run-actions">{active.status==="active"&&<button className="primary" disabled={battleActive||active.floorStarted||crewAway} onClick={()=>onStartFloor(active.id)}>{battleActive?"FINISH CURRENT BATTLE":"FIGHT FLOOR "+(active.cleared+1)}<Swords size={16}/></button>}<button disabled={battleActive||active.floorStarted} onClick={()=>onCollect(active.id)}>{active.status==="ready"?"COLLECT FULL REWARDS":active.cleared?`RETREAT · COLLECT ${money(Math.floor(active.reward.bones*active.cleared/5*.5))} BONES`:"LEAVE DUNGEON · NO CARGO"}</button></div>
   <small>Rewards are held until collection. Retreat never refunds entry stamina and grants no Prime Essence, Shards or gear.</small>
  </section>}
  {!active&&report&&<section className={"dungeon-report panel "+(report.victory?"victory":"defeat")} role="status" ref={runRef}><div><Trophy size={25}/><div><h3>{report.victory?"DUNGEON CLEARED!":"EXPEDITION ENDED"}</h3><p>{report.dungeonName} · {report.cleared}/5 floors cleared</p></div></div><p className="dungeon-prizes">+{money(report.reward.bones)} Bones · +{report.reward.essence} Prime Essence · +{report.reward.shards} Shards{report.loot?.map(item=>" · "+gearDefinition(item.baseId)?.name).join("")}</p></section>}
  <div className="dungeon-tier-groups">{tiers.map(({tier,dungeons})=><section className="dungeon-tier-group" key={tier.id}><div className="dungeon-tier-heading"><div><small>{tier.name}</small><h2>{tier.title}</h2></div><span>{dungeons.filter(d=>save.stage>=d.minStage).length}/{dungeons.length} unlocked</span></div><div className="dungeon-list">{dungeons.map(renderDungeon)}</div></section>)}</div>
  <p className="muted-note">Your route and rewards are fixed at entry. Leave between floors and resume later. Reloading during a fight ends that attempt safely; cleared progress is retained for consolation Bones.</p>
 </div>;
}
