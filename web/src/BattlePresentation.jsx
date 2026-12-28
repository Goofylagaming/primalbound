import {plainMechanic} from './bossTactics.js';
import BossTacticsPanel from './BossTacticsPanel.jsx';
import {battleResultView} from './battleResultView.js';
import EnemyCombatEffects from './EnemyCombatEffects.jsx';
import './battleResults.css';
import {COMPANION_BEHAVIOURS} from './companionBehaviours.js';
import React,{lazy,Suspense,useState,useEffect,useRef} from "react";
const CampaignRunSummary=lazy(()=>import("./CampaignRunSummary.jsx"));
import {Swords,Pause,Play,Lock,X,Zap,Shield,Heart,FastForward,VolumeX,ChevronRight,Skull,Crown,Leaf} from "lucide-react";
import {art,biomes,encounters,money,speciesForDino} from "./game.js";
import {isPrimeActive} from "./growth.js";
import {gearDefinition} from "./equipmentCatalog.js";
import {battleAppearance,battleHeadline,healthPercent} from "./battleView.js";
import SpeciesArtwork from "./SpeciesArtwork.jsx";
import {creatureArtworkSources,encounterArtworkId} from "./creatureArtwork.js";
import {hasPaintedBackground,groundOffset,facesLeft} from "./battleArtwork.js";
import "./battlePresentation.css";
import "./combatV2.css";
import "./battleWorld.css";
import CreaturePortrait from "./CreaturePortrait.jsx";
import {foeLine,storyArt,storyFoe} from "./storyFoes.js";

const fallback={rex:"🦖",tri:"🦕",stego:"🦕",deino:"🐊",ptera:"🪽",anky:"🦕",giga:"🦖"};
function DinoActor({id,name,prime=false,enemy=false,index=0,lead=false,hp,mutation=null,position=null,positionBonus=null,behaviour=null,picture=null}){
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[id]);
  const image=creatureArtworkSources(id,art);
  const single=image?.length===1&&!failed?image[0]:null;
  return <div className={["pb-actor",enemy?"pb-actor-enemy":"pb-actor-hero",prime?"is-prime":"",lead?"is-lead":"",hp===0?"is-fallen":"",picture||single&&hasPaintedBackground(single)?"is-painted":"",picture||single&&facesLeft(id)?"faces-left":""].filter(Boolean).join(" ")}
    style={{"--actor-index":index,"--ground":(picture?9:single?groundOffset(single):0)+"%"}} aria-label={name} title={name}>
    <div className="pb-actor-glow" aria-hidden="true"/>
    <div className="pb-actor-shadow" aria-hidden="true"/>
    <div className="pb-actor-model">
      {picture?<img src={picture} alt={name} draggable="false"/>:mutation?.parts?.length&&enemy&&image?.length!==1?<div className={"pb-mutant-portrait "+mutation.id} aria-label={mutation.kind}>
        {mutation.parts.map((part,i)=>art.creature[part]?<img key={part+"-"+i} src={art.creature[part]} alt="" draggable="false"/>:<span key={part+"-"+i} aria-hidden="true">🦖</span>)}
        <b className="pb-mutant-symbol" aria-hidden="true">☣</b>
       </div>:image&&!failed?<SpeciesArtwork id={id} name={name} draggable="false" onError={()=>setFailed(true)}/>:<span role="img" aria-label={name}>{fallback[id]||({"Oceans":"🐋","Fliers":"🦅","Mammals":"🐾","Deepwilds":"👾","Mythic Beasts":"🐉"}[speciesForDino({id})?.group])||"🦖"}</span>}
    </div>
    <div className="pb-actor-plinth" aria-hidden="true"/>
    {!enemy&&<>{position&&<div className="pb-actor-position" title={positionBonus?.label||position}>{position.toUpperCase()}</div>}{behaviour&&<div className="pb-actor-behaviour" title={COMPANION_BEHAVIOURS.find(b=>b.id===behaviour)?.description}>{COMPANION_BEHAVIOURS.find(b=>b.id===behaviour)?.name}</div>}<div className="pb-actor-name">{prime&&<span>✦ </span>}{name}</div></>}
  </div>;
}
function HealthBar({value,max,enemy=false}){
  const percent=healthPercent(value,max);
  return <div className={enemy?"pb-health enemy":"pb-health"}>
    <div className="pb-health-track" role="progressbar" aria-label={enemy?"Enemy health":"Pack health"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}>
      <div className="pb-health-fill" style={{width:percent+"%"}}/>
    </div>
    <span>{money(value)} <em>/ {money(max)} HP</em></span>
  </div>;
}
export default function BattlePresentation({combat,encounter,party,paused,speed,onSpeed,onPause,onClose,onContinue,onStopAuto}){
  const [minimalFx,setMinimalFx]=useState(false);
  const [showDetails,setShowDetails]=useState(false),resultRef=useRef(null),result=battleResultView(combat,encounter);
  useEffect(()=>{setShowDetails(false);if(combat.ended&&!combat.blockChain){resultRef.current?.scrollIntoView({block:'nearest'});resultRef.current?.focus({preventScroll:true});}},[combat.ended,combat.blockChain,combat.index]);
  const displayRound=Math.max(1,combat.turn+(combat.ended?0:1));
  const scene=battleAppearance(encounter.biome);
  const units=combat.units||[];
  const biome=biomes[encounter.biome];
  const event=combat.last||null;
  const tickKey=String(combat.index)+"-"+String(combat.turn);
  const foe=storyFoe(encounter),name=foe.enemy;
  const lead=event?.lead||party[0]?.id;
  const leadDino=party.find(d=>d.id===lead);
  const skill=leadDino&&speciesForDino(leadDino)?.ability;
  const fx=event&&!minimalFx&&!paused;
  const showingResult=combat.ended&&!combat.blockChain;
  return <div className="pb-battle-shade">
    <section className={"pb-battle-modal"+(showingResult?" is-finished":"")+(encounter.boss?" boss-battle":"")+(minimalFx?" minimal-fx":"")+(paused?" is-paused":"")} role="dialog" aria-modal="true" aria-labelledby="pb-battle-heading"
      style={{"--pb-glow":scene.glow,"--pb-sky":scene.sky,"--pb-mist":scene.mist,"--pb-scene":'url("'+(art.biome[encounter.biome%art.biome.length]||"")+'")',"--pb-beat":(speed===4?240:speed===2?450:940)+"ms"}}>
      <header className="pb-battle-header">
        <div className="pb-battle-identity">
          <div className="pb-battle-mark"><Swords size={23}/></div>
          <div>
            <small>{combat.ladder?combat.ladder.id.toUpperCase()+' DIFFICULTY LADDER · STAGE '+combat.ladder.stage:combat.ancientRunId?"ANCIENT HUNT · NATURAL SPECIMEN":combat.dungeonRunId?`DUNGEON FLOOR ${combat.dungeonFloor+1}/5 · TIER ${encounter.tier}`:<>{biome?.name?.toUpperCase()||"WILDERNESS"} <span> / </span> TIER {encounter.tier} · LV {encounter.tierLevel}/1,000 · STAGE {encounter.global}/{encounters.length}</>}</small>
            <h2 id="pb-battle-heading">{encounter.milestone.label.toUpperCase()} <span>· ROUND {displayRound}</span></h2>
          </div>
        </div>
        <div className="pb-battle-controls">
          <button type="button" className="pb-control pb-fx-button" aria-pressed={minimalFx} onClick={()=>setMinimalFx(v=>!v)} title="Toggle combat visual effects"><Zap size={14}/><span>{minimalFx?"FX OFF":"FX ON"}</span></button>
          {!combat.ended&&<>
            <button type="button" className="pb-control" onClick={onSpeed} title="Battle speed" aria-label={"Battle speed "+speed+" times"}><FastForward size={14}/><span>{speed}×</span></button>
            <button type="button" className="pb-control" onClick={onPause} title={paused?"Resume battle":"Pause battle"} aria-label={paused?"Resume battle":"Pause battle"}>{paused?<Play size={16}/>:<Pause size={16}/>}</button>
          </>}
          <button type="button" className="pb-control pb-close" onClick={onClose} title={showingResult?"Close battle":"Finish the battle before leaving"} aria-label={showingResult?"Close battle":"Battle in progress"}>{showingResult?<X size={18}/>:<Lock size={15}/>}</button>
        </div>
      </header>

      {showingResult&&<nav className="pb-result-views" aria-label="Battle result views"><button type="button" aria-pressed={!showDetails} onClick={()=>setShowDetails(false)}>Result</button><button type="button" aria-pressed={showDetails} onClick={()=>setShowDetails(true)}>Battle details</button></nav>}
      <div hidden={showingResult&&!showDetails} className="pb-cinematic-arena">
        <aside className="pb-party-rail pb-team-hud" aria-label="Your pack">
          <div className="pb-hud-kicker"><Leaf size={11}/> YOUR PACK <strong>{units.filter(u=>u.hp>0).length} / {units.length} ALIVE</strong></div>
          <HealthBar value={combat.heroHP} max={combat.heroMax}/>
          <ul className="pb-party-list">
            {units.map(u=><li key={u.id} className={(u.hp===0?"is-fallen ":"")+(u.id===lead?"is-lead":"")}>
              <div className="pb-party-portrait">
                <CreaturePortrait id={u.speciesId} name={u.name}/>
              </div>
              <div className="pb-party-copy">
                <b>{u.prime?"✦ ":""}{u.name}</b>
                <small>{[u.position,u.behaviour&&COMPANION_BEHAVIOURS.find(b=>b.id===u.behaviour)?.name].filter(Boolean).join(" · ")||"Companion"}</small>
                <div className="pb-party-health" title={u.name+" "+u.hp+" / "+u.max+" HP"}><i style={{width:healthPercent(u.hp,u.max)+"%"}}/></div>
                <em>{money(u.hp)} / {money(u.max)}</em>
              </div>
            </li>)}
          </ul>
        </aside>
        <div className="pb-arena-field">
        <div className="pb-arena-backdrop" style={{backgroundImage:'url("'+(art.biome[encounter.biome%art.biome.length]||"")+'")'}}/>
        <div className="pb-arena-atmosphere" aria-hidden="true"/>
        <div className="pb-arena-mist" aria-hidden="true"/>
        <div className="pb-arena-light" aria-hidden="true"/>
        <div className="pb-arena-ground" aria-hidden="true"/>
        <div className="pb-arena-ring" aria-hidden="true"/>
        <div className="pb-arena-particles" aria-hidden="true">{Array.from({length:10},(_,i)=><i key={i} style={{"--i":i}}/>)}</div>
        <div className="pb-enemy-hud">
          <div className="pb-hud-kicker">{encounter.boss?<Crown size={13}/>:<Skull size={13}/>} {encounter.primeTrial?"PRIME TRIAL RANK "+encounter.primeTrial.rank:encounter.primeFrontier?"PRIME FRONTIER HUNT "+encounter.primeFrontier.rank:encounter.boss?encounter.milestone.label.toUpperCase():"ENEMY"} <strong>LV {encounter.level}</strong></div>
          <h3>{name}</h3>
          {combat.mechanic&&<div className="pb-rank-mechanic" title={plainMechanic(combat.mechanic)}>✦ {combat.mechanic.name} · HP ×{combat.difficulty?.healthMultiplier?.toFixed(2)} · ATK ×{combat.difficulty?.attackMultiplier?.toFixed(2)}</div>}
          {encounter.mutation&&<div className="pb-mutant-warning">☣ {encounter.mutation.kind} · {encounter.mutation.attackName} <strong>{combat.mutationPhase||"GUARDING"}</strong></div>}
          <HealthBar enemy value={combat.enemyHP} max={combat.enemyMax}/>
          <EnemyCombatEffects combat={combat} encounter={encounter}/>
        </div>

        <div className="pb-combat-actors">
          <div className={"pb-player-formation pb-party-"+Math.min(units.length,3)}>
            {units.map((u,i)=><DinoActor key={u.id} id={u.speciesId} name={u.name} prime={u.prime} index={i} lead={u.id===lead} hp={u.hp} position={u.position} positionBonus={u.positionBonus} behaviour={u.behaviour}/>)}
          </div>
          <div className="pb-battle-sigil" aria-hidden="true"><Swords size={23}/></div>
          <div className="pb-enemy-formation"><DinoActor id={encounterArtworkId(encounter)} picture={foe.short&&storyArt(foe.portrait)} name={name} enemy prime={encounter.boss} mutation={encounter.mutation}/></div>
        </div>

        {combat.turn>0&&<div className="pb-hit-effects" key={tickKey} aria-hidden="true">
          <div className="pb-hero-attack" />
          <div className="pb-impact-flash"/>
          <div className="pb-damage-number pb-enemy-damage">−{money(event?.damage||0)}</div>
          {event?.reply>0&&<><div className="pb-enemy-attack"/><div className="pb-damage-number pb-hero-damage">−{money(event.reply)}</div></>}
          {event?.heal>0&&<div className="pb-damage-number pb-heal-number">+{money(event.heal)} <Heart size={13}/></div>}
          {event?.stunned&&<div className="pb-status-stun"><Zap size={14}/> STUNNED</div>}{event?.mechanicAbility&&<div className="pb-mutant-hit">✦ {event.mechanicAbility}</div>}{event?.mutationAbility&&<div className="pb-mutant-hit">☣ {event.mutationAbility}</div>}
        </div>}

        <div className="pb-arena-alerts">
        {combat.signatureForecast&&!combat.ended&&<div className="pb-guardian-warning"><Zap size={15}/> {combat.signatureForecast.label||"BOSS SIGNATURE"} INCOMING {combat.signatureForecast.rounds>1?"IN "+combat.signatureForecast.rounds+" ROUNDS":"NEXT ROUND"}</div>}
        {combat.groundHazardTurns>0&&!combat.ended&&<div className="pb-ground-hazard">UNSTABLE GROUND · {combat.groundHazardTurns} TURNS</div>}
        {combat.bossPhase!=="NORMAL"&&!combat.ended&&<div className="pb-guardian-enraged">{combat.bossPhaseLabel||"ENRAGED BOSS"}</div>}
        </div>
        {paused&&<div className="pb-arena-paused"><Pause size={21}/><span>BATTLE PAUSED</span></div>}
        {combat.ended&&!combat.blockChain&&<div className={"pb-arena-finished "+(combat.victory?"is-victory":"is-defeat")}>
          <div className="pb-result-emblem">{combat.victory?<Crown size={30}/>:<Skull size={29}/>}</div>
          <strong>{combat.victory?"VICTORY":"DEFEAT"}</strong>
          <small>{combat.victory?"THE WARPACK PREVAILS":"REGROUP AND RETURN STRONGER"}</small>
        </div>}
        {!combat.ended&&<div className="pb-scene-caption"><span className="pb-live-dot"/> {paused?"BATTLE HALTED":event?battleHeadline(event,leadDino&&speciesForDino(leadDino)):"YOUR PACK TAKES THE FIELD"} </div>}
        </div>
      </div>

      <div className="pb-battle-bottom">
        <div hidden={showingResult&&!showDetails} className="pb-chronicle">
          <BossTacticsPanel encounter={encounter} combat={combat}/>
          {combat.synergies?.length>0&&<div className="pb-synergy-bar"><Shield size={12}/> {combat.synergies.map(x=>x.name).join(" · ")}</div>}
          {combat.formationSynergy&&<div className="pb-synergy-bar pb-formation-synergy"><Shield size={12}/> {combat.formationSynergy.name} · {combat.formationSynergy.description}</div>}
          {units.some(u=>u.setBonus?.sets?.some(s=>s.count>=2))&&<div className="es-battle-sets">ACTIVE SETS · {units.flatMap(u=>(u.setBonus?.sets||[]).filter(s=>s.count>=2).map(s=>u.name+": "+s.name+" "+s.count+"/3")).join(" · ")}</div>}
          {event?.attacks?.length>0&&<div className="pb-attack-summary">{event.attacks.map(a=><span key={a.id}><b>{a.name}</b> +{money(a.damage)} DMG{a.ability&&<em> · {a.ability}</em>}</span>)}</div>}
          {event?.mechanicEvent?.hits?.length>0&&<div className="pb-attack-summary" aria-label="Guardian signature damage">
            {event.mechanicEvent.hits.map(hit=><span key={hit.targetId}><b>{units.find(unit=>unit.id===hit.targetId)?.name||hit.position}</b> took {money(hit.damage)} damage</span>)}
          </div>}
          {event?.stunned&&<p className="pb-synergy-bar">Stunned: the enemy skipped its attack this round.</p>}
          <div className="pb-chronicle-title"><Zap size={13}/> LIVE COMBAT LOG <span>ROUND {displayRound}</span></div>
          <div className="pb-chronicle-messages" role="log" aria-live="off">{combat.feed.slice(-4).map((line,i)=><p key={i}>{foeLine(line,encounter,foe)}</p>)}</div>
        </div>
        <div className="pb-battle-status" ref={resultRef} tabIndex={-1}>
          {combat.blockChain?<>
            <small>EXPEDITION TRAIL</small>
            <h3 role="status">{combat.chainNote||"Next stage"}</h3>
          </>:combat.ended?<>
            <small>{combat.campaignSummary?combat.campaignSummary.trail.toUpperCase():combat.victory?"ENCOUNTER CLEARED":"ENCOUNTER FAILED"}</small>
            <h3>{combat.campaignSummary?combat.campaignSummary.title:combat.victory?'VICTORY':'DEFEAT'}</h3>
            {combat.campaignSummary?<Suspense fallback={<p role="status">Adding up the trail…</p>}><CampaignRunSummary summary={combat.campaignSummary}/></Suspense>:<><strong>{result.title}</strong>
            {result.reward&&<p>{money(result.reward.bones)} Bones · {result.reward.essence} Prime Essence{result.showShards?' · '+result.reward.shards+' Shards':''}{result.loot.length?' · '+result.loot.map(item=>gearDefinition(item.baseId)?.name).filter(Boolean).join(' · '):''}</p>}</>}
            <p>{combat.victory
              ? <>{units.filter(unit=>unit.hp>0).length} of {units.length} companions still standing after {combat.turn} {combat.turn===1?"round":"rounds"}.</>
              : <>Your pack fell after {combat.turn} {combat.turn===1?"round":"rounds"}. {foe.short||name} had {money(combat.enemyHP)} health remaining.</>}</p>
            {result.heldCargo&&<p>{money(result.heldCargo.bones)} Bones · {result.heldCargo.fossils} fossil find</p>}{result.note&&<p>{result.note}</p>}
            {combat.autoStopReason&&<p role="status" className="journey-stop-reason">Auto Journey: {combat.autoStopReason}</p>}
            <button className="pb-continue" onClick={onContinue}>{combat.campaignSummary?.campaignComplete?"RETURN TO EXPEDITION":combat.ladder?"RETURN TO DIFFICULTY LADDER":combat.ancientRunId?"RETURN TO ANCIENT HUNTS":combat.dungeonRunId?"RETURN TO DUNGEON":combat.operationId?"RETURN TO OPERATION":combat.primeTrialId||combat.primeFrontierId?"RETURN TO PRIME FORGE":combat.autoNext?"AUTO-ADVANCE STARTING…":combat.victory?"CONTINUE JOURNEY":"RETURN TO EXPEDITION"} <ChevronRight size={16}/></button>
            {combat.autoNext&&!combat.blockChain&&<button className="pb-stop-auto" onClick={onStopAuto}>STOP AUTO-ADVANCE</button>}
          </>:<>
            <div className="pb-status-orb"><Swords size={26}/></div>
            <strong>{paused?"HOLDING POSITION":"AUTO BATTLE ACTIVE"}</strong>
            <p>{paused?"Resume to continue the fight.":"Your dinosaurs fight as a team. Abilities, gear and mutations determine the result."}</p>
            <div className="pb-round-indicator"><span className="pb-live-dot"/> {speed}× BATTLE SPEED</div>
          </>}
        </div>
      </div>
    </section>
  </div>;
}
