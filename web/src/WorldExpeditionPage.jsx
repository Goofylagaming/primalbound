import {plainMechanic} from './bossTactics.js';
import BossTacticsPanel from './BossTacticsPanel.jsx';
import JourneyAutomationPanel from './JourneyAutomationPanel.jsx';
import React,{useState} from 'react';
import './expeditionWorkspace.css';
import './stoneWildResearch.css';
import {storyFoe} from './storyFoes.js';
import FoePortrait from './FoePortrait.jsx';
import {art,biomes,encounters,species,EXPEDITION_TIERS,money,STAGES_PER_TIER,STAGES_PER_BIOME,expeditionAscension,speciesForDino} from "./game.js";
import {Map,Flame,Star,Lock,CheckCircle2,ChevronRight,Crown,Coins,Zap,Dna,Swords,Shield} from "lucide-react";
import {STAMINA_REGEN_MS,SWEEP_COUNTS,todayKey} from "./progressionState.js";
import {REST_AMOUNT,brewReadyIn,BREW_HERBS,BREW_BONES,BREW_AMOUNT} from "./staminaRecovery.js";
import Portrait from "./CreaturePortrait.jsx";
import {EncounterSetLoot} from "./EncounterSetLoot.jsx";

const DifficultyLadderPanel=React.lazy(()=>import("./DifficultyLadderPanel.jsx"));
const ExpeditionWorldMap=React.lazy(()=>import("./ExpeditionWorldMap.jsx"));
const LivingEventCalendar=React.lazy(()=>import("./LivingEventCalendar.jsx"));

export default function WorldExpeditionPage({onDifficultyBattle,onOfflineJourney,battleActive,battlePreparing,biome,changeBiome,changeTier,claimReadyTierRewards,claimTierReward,current,currentBossDifficulty,expeditionTierIndex,group,openMapActivity,openTraining,packPower,readyTierCacheCount,recoverEnergy,save,setGroup,setSave,setStage,stage,stamina,staminaNext,startBattle,sweepStage,tick,tierCache,tierCacheClaimed,tierCacheProgress,tierCacheReady}){
 const [workspace,setWorkspace]=useState('route'),[query,setQuery]=useState('');
 const [plannedSweeps,setPlannedSweeps]=useState(null);
 const [sweeping,setSweeping]=useState(false);
 const batches=plannedSweeps?.stage===stage?plannedSweeps.counts:[];
 const sweepCost=batches.reduce((total,count)=>total+count,0);
 const inspectedPack=(save.formation||save.active).map(id=>save.dinos.find(d=>d.id===id&&d.owned)).filter(Boolean);
 async function runPlannedSweeps(){
  setSweeping(true);
  try{if(await sweepStage(batches))setPlannedSweeps(null);}
  finally{setSweeping(false);}
 }

 const selectedTier=EXPEDITION_TIERS[expeditionTierIndex],tierCleared=Math.max(0,Math.min(STAGES_PER_TIER,save.stage-selectedTier.min));
 function selectTier(index){setQuery('');changeTier(index);}
 return <div className="expedition-workspace-page sw-expedition">
    <section className="hero" style={{backgroundImage:biome<art.biome.length?`linear-gradient(90deg,rgba(20,13,7,.97),rgba(25,17,9,.76) 48%,rgba(25,17,9,.07)),url("${art.biome[biome]}")`:`radial-gradient(circle at 80% 30%,hsl(${(biome*44)%360} 35% 30%),transparent 56%),linear-gradient(130deg,#1e140c,hsl(${(biome*44)%360} 35% 14%),#130d07)`}}><div><span className="eyebrow">EXPEDITION TIER {expeditionTierIndex+1} · BIOME {biome+1}</span><h1>{biomes[biome].name.toUpperCase()}</h1><p>{biomes[biome].subtitle}. Lead a pack of ancient creatures through 50 encounters and mighty guardians. Each expedition tier contains 1,000 levels across all 20 biomes.</p><div className="hero-tags"><span>🌍 {biomes.length} BIOMES</span><span>⚔ {encounters.length} LEVELS</span><span>🦖 {species.length} SPECIES</span></div></div></section>
    <section className="panel ew-tier-context"><label>Expedition tier<select aria-label="Expedition tier" value={expeditionTierIndex} onChange={e=>selectTier(Number(e.target.value))}>{EXPEDITION_TIERS.map((tier,i)=><option key={tier.id} value={i}>{tier.name} · {tier.title}{save.stage<tier.min?' · locked at '+money(tier.min):''}</option>)}</select></label><div><strong>{selectedTier.title}</strong><small>Stages {money(selectedTier.min)}–{money(selectedTier.max)} · {tierCleared}/1,000 cleared</small><small>{selectedTier.id===1?'Wildlands rewards':'Bones ×'+selectedTier.rewardMultiplier.toFixed(2)+' · rank bonuses'}</small></div></section>
    <nav className="ew-workspaces" aria-label="Expedition workspaces">{[['route','Route & encounter'],['difficulty','Difficulty Ladder'],['settings','Journey settings'],['rewards','Tier rewards'],['events','Event Calendar'],['map','World Map']].map(([id,label])=><button type="button" key={id} aria-pressed={workspace===id} onClick={()=>setWorkspace(id)}>{label}{id==='rewards'&&readyTierCacheCount>0&&<small> · {readyTierCacheCount} ready</small>}</button>)}</nav>
    {workspace==='difficulty'&&<React.Suspense fallback={<p role="status">Loading Difficulty Ladder…</p>}><DifficultyLadderPanel save={save} battleActive={battleActive} battlePreparing={battlePreparing} onStart={onDifficultyBattle} onNormal={()=>setWorkspace('route')}/></React.Suspense>}
    {workspace==='map'&&<React.Suspense fallback={<p role='status'>Loading map…</p>}><ExpeditionWorldMap save={save} tierIndex={expeditionTierIndex} biome={biome} onRoute={index=>{changeBiome(index);setWorkspace('route');}} onActivity={openMapActivity}/></React.Suspense>}
    {workspace==='events'&&<React.Suspense fallback={<p role="status">Loading events…</p>}><LivingEventCalendar now={tick}/></React.Suspense>}
    <div hidden={workspace!=='settings'} className="ew-settings">    <section className="panel stamina-recovery" aria-label="Recover stamina"><div className="stamina-recovery-copy"><strong><Flame size={18}/> STAMINA RECOVERY · {stamina.value}/100</strong><small>1 free stamina every {STAMINA_REGEN_MS/60000} minutes · {stamina.value===100?"Full":Math.ceil(staminaNext/60000)+" min to next point"}</small></div>
      <button disabled={stamina.value>=100||save.recovery?.day===todayKey(tick)} onClick={()=>recoverEnergy("rest")}>🌿 DAILY REST +{REST_AMOUNT}</button>
      <button disabled={stamina.value>=100||brewReadyIn(save,tick)>0||(!(save.workshop?.tonics>0)&&(save.idle.herbs<BREW_HERBS||save.bones<BREW_BONES))} onClick={()=>recoverEnergy("brew")}>🧪 HERB TONIC +{BREW_AMOUNT}<small>{brewReadyIn(save,tick)>0?"Ready in "+Math.ceil(brewReadyIn(save,tick)/60000)+" min":save.workshop?.tonics>0?"Use stored tonic ("+save.workshop.tonics+")":BREW_HERBS+" Herbs + "+BREW_BONES+" Bones"}</small></button>
     </section>
    <JourneyAutomationPanel save={save} setSave={setSave} battleActive={battleActive} battlePreparing={battlePreparing} onOfflineJourney={onOfflineJourney} tick={tick}/>
</div><div hidden={workspace!=='rewards'} className="ew-rewards">    <section className="panel tier-cache" aria-label="Expedition tier completion cache">
      <div className="tier-cache-copy"><small><Crown size={16}/> EXPEDITION TIER {tierCache.tierId} COMPLETION CACHE</small>
       <h3>{EXPEDITION_TIERS[expeditionTierIndex].title} · Final Guardian Reward</h3>
       <p>Clear global stage {money(tierCache.max)} to unlock a one-time reward. Previously completed tiers can still claim theirs.</p></div>
      <div className="tier-cache-prizes"><span><Coins size={15}/> {money(tierCache.bones)} BONES</span><span><Zap size={15}/> {money(tierCache.essence)} PRIME</span><span><Dna size={15}/> {money(tierCache.shards)} SHARDS</span></div>
      <button className="tier-cache-claim" disabled={!tierCacheReady||tierCacheClaimed} onClick={()=>claimTierReward(tierCache.tierId)}>{tierCacheClaimed?"✓ CLAIMED":tierCacheReady?"CLAIM TIER CACHE":"LOCKED · CLEAR STAGE "+money(tierCache.max)}</button>
    </section>
    <details className="tier-reward-preview">
      <summary>Compare all 10 tier completion rewards · {readyTierCacheCount} ready</summary>
      <p>Each cache is a one-time reward for defeating that tier’s final guardian. Earlier completed caches stay available until claimed.</p>
      <div className="tier-reward-actions"><small>{readyTierCacheCount} completed {readyTierCacheCount===1?"cache is":"caches are"} ready to collect.</small><button disabled={!readyTierCacheCount} onClick={claimReadyTierRewards}>{readyTierCacheCount?"CLAIM ALL READY CACHES":"NO READY CACHES"}</button></div>
      <div className="tier-reward-list" aria-label="Completion cache rewards by tier">
       {tierCacheProgress.map(cache=>{
        const tier=EXPEDITION_TIERS[cache.tierId-1],selected=cache.tierId===tierCache.tierId;
        const status=cache.status==="claimed"?"CLAIMED":cache.status==="ready"?"READY TO CLAIM":"CLEAR STAGE "+money(cache.max);
        return <article className={"tier-reward-row"+(selected?" selected":"")} key={cache.tierId} aria-current={selected?"true":undefined}>
         <div className="tier-reward-name"><strong>TIER {String(cache.tierId).padStart(2,"0")}</strong><small>{tier.title} · {money(cache.max)}</small></div>
         <span><Coins size={14}/> {money(cache.bones)} Bones</span><span><Zap size={14}/> {money(cache.essence)} Prime</span><span><Dna size={14}/> {money(cache.shards)} Shards</span>
         <small className={"tier-reward-status "+cache.status}>{status}</small>
         <button disabled={selected} onClick={()=>selectTier(cache.tierId-1)}>{selected?"VIEWING":"VIEW TIER"}</button>
        </article>;
       })}
      </div>
    </details>
</div>
    <div hidden={workspace!=='route'} className="ew-route-grid"><aside className="panel ew-biomes"><h2>Choose your biome</h2><label>Search biomes<input aria-label="Search expedition biomes" value={query} onChange={e=>setQuery(e.target.value)}/></label><p>Search filters the list. Select a biome to change your route.</p><div aria-label="Expedition biome browser">{biomes.map((b,i)=>({b,i})).filter(({b})=>b.name.toLowerCase().includes(query.trim().toLowerCase())).map(({b,i})=>{const first=expeditionTierIndex*STAGES_PER_TIER+i*STAGES_PER_BIOME+1;return <button type="button" key={b.id} aria-pressed={biome===i} onClick={()=>changeBiome(i)}><span>{b.icon}</span><div><strong>{b.name}</strong><small>{Math.max(0,Math.min(50,save.stage-first))}/50 cleared · {save.stage<first?'STAGE '+money(first):'AVAILABLE'}</small></div></button>;})}</div>{!biomes.some(b=>b.name.toLowerCase().includes(query.trim().toLowerCase()))&&<p>No biomes match this search.</p>}<a href="#expedition-encounter">View selected encounter →</a></aside><div className="ew-trail">
    <div className="section-title"><div><span>{biomes[biome].name.toUpperCase()} · {EXPEDITION_TIERS[expeditionTierIndex].name.toUpperCase()}</span><h2>Expedition trail</h2></div><small>BIOME LV {current.level}/50 · TIER LV {current.tierLevel}/1,000</small></div>
    <div className="world-grid"><section className="panel"><div className="panel-heading"><span><Map size={17}/> {biomes[biome].name.toUpperCase()}</span><small>BIOME {biome+1} · TIER {expeditionTierIndex+1}</small></div><div className="groups" role="group" aria-label="Encounter groups">{[0,1,2,3,4].map(i=><button type="button" aria-pressed={group===i} className={group===i?"active":""} key={i} onClick={()=>{
      setGroup(i);setStage(expeditionTierIndex*STAGES_PER_TIER+biome*STAGES_PER_BIOME+i*10+1);
    }}>LV {i*10+1}–{(i+1)*10}</button>)}</div>
    <div className="stages" role="group" aria-label="Expedition encounters">{Array.from({length:10},(_,i)=>{
      const n=expeditionTierIndex*STAGES_PER_TIER+biome*STAGES_PER_BIOME+group*10+i+1,e=encounters[n-1];
      return <button type="button" key={n} aria-label={'Stage '+n+' · '+storyFoe(e).enemy} aria-pressed={stage===n} onClick={()=>setStage(n)} title={e.milestone.label} className={(stage===n?"picked ":"")+(e.boss?"boss":"")}><span>{n>save.stage?"🔒":e.milestone.icon}</span><b>LV {e.level}</b><small>{n<save.stage?"CLEARED":n===save.stage?"READY":"LOCKED"}</small></button>;
    })}</div><div className="panel-footer">Each tier has 1,000 stages · Elite every 10 · Mini-boss every 50 · Major Boss every 100 · Biome Guardian at 500 · Tier Apex at 1,000</div></section>
    <section className="panel encounter sw-encounter-record" id="expedition-encounter" aria-label="Selected expedition encounter" data-stage={stage}>
     <div className="panel-heading"><span>ENCOUNTER {String(current.level).padStart(2,"0")}/50 · GLOBAL STAGE {money(current.global)}</span><small>{stage<save.stage?"✓ CLEARED":stage===save.stage?"● READY":"🔒 LOCKED"}</small></div>
     <div className="sw-encounter-layout">
      <div className="sw-encounter-stage"><div className="sw-field-heading"><span className="sw-paper-kicker">INTO THE WILDS · {biomes[biome].name}</span><h3>{current.name}</h3>{current.boss&&<div className="boss-label"><Crown size={13}/> {current.milestone.label.toUpperCase()}</div>}</div>
       <div className="encounter-art"><FoePortrait foe={storyFoe(current)} prime={current.boss}/></div>
       <div className="sw-encounter-caption"><small>HOSTILE CREATURE</small><div className="enemy-title"><Swords size={18}/>{storyFoe(current).enemy}</div></div>
       <div className="sw-field-rewards"><span className="sw-paper-kicker">Victory supplies</span><div className="loot"><span><Coins size={15}/> +{money(current.reward)} Bones</span><span><Zap size={15}/> +{current.essence} Prime</span>{current.boss&&<span><Dna size={15}/> +{current.shards} repeat Shards</span>}</div>{current.boss&&stage>=save.stage&&<div className="first-clear-reward"><Crown size={15}/> FIRST CLEAR BONUS <b>+{money(current.firstClear.bones)} Bones · +{current.firstClear.essence} Prime · +{current.firstClear.shards} Shards</b></div>}</div>
      </div>
      <aside className="sw-encounter-inspector" aria-label="Encounter field notes"><h2 className="sw-paper-tab">Field notes</h2>
       <div className="meter-caption"><span>Enemy threat</span><b>{money(current.power)} PWR</b></div><div className="meter"><div style={{width:Math.min(100,current.power/20)+"%"}}/></div>
       {current.mutation&&<div className="pb-encounter-mutation"><strong>☣ GENETIC ANOMALY · {current.mutation.kind}</strong><span>{current.mutation.description}</span><small>Special attack: {current.mutation.attackName} · Enhanced Guardian rewards</small></div>}
       {current.boss&&<div className="pb-encounter-mechanic"><strong>✦ {current.milestone.mechanic.name}</strong><span>{plainMechanic(current.milestone.mechanic)}</span><small>Enemy Health ×{currentBossDifficulty.healthMultiplier.toFixed(2)} · attack ×{currentBossDifficulty.attackMultiplier.toFixed(2)}{currentBossDifficulty.rewardMultiplier>1?" · boss rewards ×"+currentBossDifficulty.rewardMultiplier.toFixed(2):""}</small></div>}
       <BossTacticsPanel encounter={current}/><EncounterSetLoot encounter={current}/>
       <section className="sw-field-pack" aria-label="Your active pack"><h4>Your pack</h4>{inspectedPack.map(d=>{const definition=speciesForDino(d);return <div className="sw-field-companion" key={d.id} data-companion-id={d.id}><Portrait id={d.speciesId||d.id} name={definition?.species||d.name||d.id}/><div><strong>{d.name||definition?.name||d.id}</strong><small>{definition?.role} · Level {d.level}</small></div></div>;})}{!inspectedPack.length&&<p>No owned companions are selected.</p>}</section>
       <button type="button" className="practice-encounter-link" onClick={()=>openTraining(current.global)}><Shield size={15}/>PRACTISE THIS ENCOUNTER · NO COST</button>
       <button type="button" className="primary" disabled={stage>save.stage||battlePreparing} onClick={()=>startBattle(stage)}><Swords size={17}/>{stage>save.stage?"CLEAR PREVIOUS STAGE":battlePreparing?"PREPARING BATTLE…":"ENTER AUTO BATTLE"}<ChevronRight size={16}/></button>
      </aside>
     </div>
    {stage<save.stage&&<div className="repeat-runs"><div className="repeat-title"><Flame size={15}/><b>REPEAT CLEARED STAGE</b><small>{stamina.value} stamina ready · 1 per run</small></div><div className="repeat-buttons">{SWEEP_COUNTS.map(runs=><button key={runs} disabled={stamina.value<runs} onClick={()=>sweepStage(runs)}><b>{runs}× RUN</b><small><Flame size={13}/> {runs} stamina</small></button>)}</div><details><summary>Plan a sweep queue</summary>
      <p>Queue up to five batches on this stage. Running the queue costs {sweepCost} stamina.</p>
      <div className="repeat-buttons">{SWEEP_COUNTS.map(count=><button key={count} disabled={sweeping||batches.length>=5} onClick={()=>setPlannedSweeps({stage,counts:[...batches,count]})}>Queue {count}&times;</button>)}</div>
      {batches.length>0&&<p aria-live="polite">Queued: {batches.join(" + ")} runs</p>}
      <button disabled={sweeping||!batches.length||sweepCost>stamina.value} onClick={runPlannedSweeps}>Run queued sweeps</button>
      <button disabled={sweeping||!batches.length} onClick={()=>setPlannedSweeps(null)}>Clear queue</button>
    </details><div className="repeat-tip">Each sweep grants the stage's standard Bones and Prime rewards. Stamina restores every {STAMINA_REGEN_MS/60000} minutes.</div></div>}
    <div className="pack-power"><Shield size={16}/> PACK POWER <b>{money(packPower)}</b>{expeditionAscension(save.stage)>1&&<small> · TIER ASCENSION ×{expeditionAscension(save.stage).toFixed(2)}</small>}</div></section></div>
 </div></div></div>;
}
