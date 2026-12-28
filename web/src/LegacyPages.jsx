import {challengeTitan} from './titanActions.js';
import {recordMastery} from './legacySystems.js';
import TalentBuildPanel from "./TalentBuildPanel.jsx";
import React,{useEffect,useMemo,useRef,useState} from "react";
import {Swords,Heart,Shield,Zap,Crown,Star,Coins,Flame,CheckCircle2,Lock,ArrowUpCircle,Trophy,Map,ChevronRight,Clock} from "lucide-react";
import {species,biomes,encounters,art,money,speciesForDino} from "./game.js";
import {growthPercent} from "./growth.js";
import {todayKey} from "./progressionState.js";
import {TALENT_BRANCHES,MASTERY_TIERS,earnedTalentPoints,spentTalentPoints,availableTalentPoints,talentBonuses,titanThreat,titanPowerBonus,titanStaminaCost} from "./legacySystems.js";
import SpeciesArtwork from "./SpeciesArtwork.jsx";
import {creatureArtworkSources} from "./creatureArtwork.js";

import {workspacePage,WORKSPACE_PAGE_SIZE} from "./workspacePage.js";
import "./talentWorkspace.css";
import "./huntWorkspaces.css";

function DinosaurThumbnail({id,name}){
 const [fallback,setFallback]=useState(false);
 return <span className="legacy-portrait">{creatureArtworkSources(id,art)&&!fallback?<SpeciesArtwork portrait id={id} name={name} onError={()=>setFallback(true)}/>:<span>🦖</span>}</span>;
}
export function TalentPage({save,onTalent,onBuildAction,battleActive=false,initialId=null}){
 const owned=save.dinos.filter(d=>d.owned);
 const [selected,setSelected]=useState(initialId||save.active[0]||"rex");
 const [workspace,setWorkspace]=useState('invest'),[query,setQuery]=useState(''),[group,setGroup]=useState('All companions'),[page,setPage]=useState(()=>Math.max(1,Math.floor(owned.findIndex(d=>d.id===initialId)/WORKSPACE_PAGE_SIZE)+1)),browserRef=useRef(null);
 const matches=owned.filter(d=>{const sp=speciesForDino(d),needle=query.trim().toLowerCase();return (!needle||[d.name,sp.name,sp.species].some(value=>value?.toLowerCase().includes(needle)))&&(group==='All companions'||group==='Active pack'&&save.active.includes(d.id)||group==='Points available'&&availableTalentPoints(d)>0);});
 const browser=workspacePage(matches,{page,selectedId:selected});
 // Pin an action's individual even if their last point removes them from a filter.
 const dino=selected?owned.find(d=>d.id===selected):browser.selected;
 useEffect(()=>{browserRef.current?.scrollTo(0,0);},[browser.page,query,group]);
 function resetBrowser(){setPage(1);setSelected(null);}

 const s=dino?speciesForDino(dino):null;
 const talents=dino?.talents||{};
 const earned=earnedTalentPoints(dino),spent=spentTalentPoints(dino),available=availableTalentPoints(dino);
 const bonus=talentBonuses(dino);
 return <div className="legacy-page tw-page"><div className="page-title"><span>DINOSAUR SPECIALISATIONS · PERSONAL SKILLS</span><h1>TALENT TREES</h1><p>Your dinosaurs earn one permanent talent point every 10% growth. Invest up to five ranks in each talent path and create distinct builds for hunting, endurance and survival.</p></div>
  <div className="talent-overview"><div><Star size={23}/><strong>{earned}</strong><small>POINTS EARNED</small></div><div><ArrowUpCircle size={23}/><strong>{spent}</strong><small>POINTS INVESTED</small></div><div><Zap size={23}/><strong>{available}</strong><small>AVAILABLE TO SPEND</small></div></div>
  <div className="talent-layout"><section className="panel talent-select"><h2>CHOOSE A COMPANION</h2><label>Search companions<input aria-label="Search Talent companions" value={query} onChange={e=>{setQuery(e.target.value);resetBrowser();}} placeholder="Name or species…"/></label><label>Collection group<select aria-label="Talent companion group" value={group} onChange={e=>{setGroup(e.target.value);resetBrowser();}}>{['All companions','Active pack','Points available'].map(value=><option key={value}>{value}</option>)}</select></label><p>{browser.from}–{browser.to} of {browser.total} matching · {owned.length} owned</p><div ref={browserRef} className="tw-companions" aria-label="Talent companion browser">{browser.items.map((d,index)=>{const sp=speciesForDino(d);return <button type="button" key={d.id} aria-label={'Inspect '+(d.name||sp.name)+' · companion '+(browser.from+index)} aria-pressed={dino?.id===d.id} className={dino?.id===d.id?'selected':''} onClick={()=>setSelected(d.id)}><DinosaurThumbnail id={d.speciesId||d.id} name={sp.species}/><span><b>{d.name||sp.name}</b><small>{sp.species} · {growthPercent(d)}% Growth</small><small>{availableTalentPoints(d)} unused point(s)</small></span></button>})}</div><nav className="tw-pages" aria-label="Talent companion pages"><button type="button" disabled={browser.page===1} onClick={()=>{setPage(browser.page-1);setSelected(null);}}>Previous</button><span>Page {browser.page} of {browser.pages}</span><button type="button" disabled={browser.page===browser.pages} onClick={()=>{setPage(browser.page+1);setSelected(null);}}>Next</button></nav>{!browser.total&&<p>No companions match these filters.</p>}<button type="button" onClick={()=>{setQuery('');setGroup('All companions');resetBrowser();}}>Clear Talent filters</button><a href="#talent-selected">View selected companion →</a></section>
   <section className="panel talent-board" id="talent-selected" aria-label="Selected Talent companion" data-companion-id={dino?.id}>{dino&&<><header><DinosaurThumbnail key={dino.speciesId||dino.id} id={dino.speciesId||dino.id} name={s.species}/><div><span>{s.species.toUpperCase()} · {s.role.toUpperCase()}</span><h2>{dino.name||s.name}</h2><p>{growthPercent(dino)}% Growth · {available} points available</p></div></header>
    <nav className="tw-workspaces" aria-label="Talent workspaces">{[['invest','Invest points'],['builds','Builds & reallocation']].map(([value,label])=><button type="button" key={value} aria-pressed={workspace===value} onClick={()=>setWorkspace(value)}>{label}</button>)}</nav>
    {!matches.some(d=>d.id===dino.id)&&<p role="status">The selected companion no longer matches this filter. They stay selected until you choose another companion.</p>}
    <div hidden={workspace!=='builds'}><TalentBuildPanel initiallyExpanded key={dino.id} save={save} dino={dino} onAction={action=>{setSelected(dino.id);return onBuildAction(action);}} battleActive={battleActive}/></div>
    <div hidden={workspace!=='invest'}><div className="talent-total"><span><Swords size={16}/> +{Math.round((bonus.attack-1)*100)}% ATK</span><span><Heart size={16}/> +{Math.round((bonus.hp-1)*100)}% HP</span><span><Zap size={16}/> {bonus.regen} healing on every fourth round</span></div>
    <div className="talent-branches">{TALENT_BRANCHES.map(branch=>{const rank=talents[branch.id]||0;return <article key={branch.id} className="talent-branch"><span className="talent-emoji">{branch.icon}</span><h3>{branch.name}</h3><p>{branch.description}</p><strong>{branch.perRank}</strong><div className="talent-pips">{Array.from({length:branch.maxRank},(_,i)=><span key={i} className={i<rank?"filled":""}/>)}</div><div className="talent-rank">RANK {rank}/{branch.maxRank}</div><button disabled={available===0||rank>=branch.maxRank} onClick={()=>{setSelected(dino.id);onTalent(dino.id,branch.id);}}><ArrowUpCircle size={15}/>{rank>=branch.maxRank?"MAX RANK":available===0?"NEED A TALENT POINT":"INVEST 1 POINT"}</button></article>})}</div>
    <div className="talent-footer"><b>NEXT TALENT POINT</b><span>{growthPercent(dino)>=100?"ALL 10 POINTS EARNED":Math.min(100,(earned+1)*10)+"% GROWTH"}</span></div>
    </div></>}{!dino&&<p>No companion selected. Choose a result or clear the Talent filters.</p>}</section></div></div>;
}
export function HuntsPage({save,stamina,packPower,onHunt:providedHunt,onClaim,onSave:setSave,onMessage:showMessage}){
function fightTitan(index){
  const result=challengeTitan(save,index,packPower,biomes,encounters,Date.now());
  if(!result.ok){showMessage(result.reason);return result;}
  setSave(previous=>{const updated=challengeTitan(previous,index,packPower,biomes,encounters,Date.now());return updated.ok?(updated.victory?recordMastery(updated.save,biomes[index].id,3):updated.save):previous;});
  showMessage(result.victory?"Titan conquered! A permanent trophy aura unlocked.":"Your pack survived "+result.cleared+" of 3 Titan phases.");
  return result;
 }
 const onHunt=providedHunt||fightTitan;
 const [selected,setSelected]=useState(Math.min(biomes.length-1,Math.floor((Math.min(encounters.length,save.stage)-1)/50)));
 const [result,setResult]=useState(null),[workspace,setWorkspace]=useState('hunt'),[query,setQuery]=useState('');
 const b=biomes[selected],mastery=save.mastery?.[b.id]||{wins:0,claimed:[]},unlocked=save.stage>(selected+1)*50;
 const threat=titanThreat(selected,encounters),clears=save.titans?.clears?.[b.id]||0;
 const today=todayKey(),defeatedToday=save.titans?.lastWinDay?.[b.id]===today;
 const totalWins=Object.values(save.mastery||{}).reduce((n,x)=>n+(x.wins||0),0);
 return <div className="legacy-page hw-titans"><div className="page-title"><span>ENDGAME · SINGLE-PLAYER CHALLENGES</span><h1>TITAN HUNTS & BIOME MASTERY</h1><p>Return to conquered biomes, defeat their Prime Titan and earn permanent regional mastery rewards. Battle victories and stamina-powered 2×/5×/10× sweeps all contribute to mastery.</p></div>
  <div className="talent-overview hunt-overview"><div><Trophy size={23}/><strong>{Object.values(save.titans?.clears||{}).filter(x=>x>0).length}/{biomes.length}</strong><small>UNIQUE TITANS DEFEATED</small></div><div><Swords size={23}/><strong>{money(totalWins)}</strong><small>BIOME VICTORIES</small></div><div><Zap size={23}/><strong>+{Math.round((titanPowerBonus(save.titans)-1)*100)}%</strong><small>TITAN TROPHY ATTACK AURA</small></div></div>
  <div className="hunt-layout"><section className="panel hunt-select"><h2>CHOOSE A BIOME</h2><label>Search biomes<input aria-label="Search Titan biomes" value={query} onChange={e=>setQuery(e.target.value)}/></label><p className="hw-search-note">Search filters the list. Choose a biome to change the selected challenge.</p><div className="hw-biome-list" aria-label="Titan biome browser">{biomes.map((biome,i)=>({biome,i})).filter(({biome})=>biome.name.toLowerCase().includes(query.trim().toLowerCase())).map(({biome,i})=><button key={biome.id} className={selected===i?"selected":""} onClick={()=>{setSelected(i);setResult(null);if(workspace==='result')setWorkspace('hunt');}}><span>{biome.icon}</span><div><b>{biome.name}</b><small>{save.mastery?.[biome.id]?.wins||0} local victories · {(save.titans?.clears?.[biome.id]||0)>0?"Titan conquered":"Titan undefeated"}</small></div><ChevronRight size={14}/></button>)}</div><a href="#titan-selected">View selected biome →</a></section>
   <section className="hunt-main" id="titan-selected" aria-label="Selected Titan biome"><nav className="hw-workspaces" aria-label="Titan workspaces">{[['hunt','Titan challenge'],['mastery','Biome mastery'],['result','Hunt result']].map(([value,label])=><button type="button" key={value} aria-pressed={workspace===value} onClick={()=>setWorkspace(value)}>{label}</button>)}</nav><div hidden={workspace!=='result'}>{!result&&<p>No hunt result to inspect.</p>}{result&&<div className={"hunt-result panel "+(result.victory?"won":"lost")}><h2>{result.victory?"TITAN CONQUERED!":"TITAN HUNT FAILED"}</h2><p>{result.biome.name} · {result.cleared}/3 phases survived</p><div className="hunt-result-phases">{result.phases.map(p=><span key={p.phase} className={p.phase<=result.cleared?"won":""}>{p.phase<=result.cleared?"✓":"✕"} PHASE {p.phase}</span>)}</div><p>+{money(result.reward.bones)} Bones · +{result.reward.essence} Prime · +{result.reward.shards} Shards</p><button onClick={()=>{setResult(null);setWorkspace('hunt');}}>CLOSE RESULTS</button></div>}
   </div><div hidden={workspace!=='hunt'}><div className="panel titan-card" style={{background:`radial-gradient(circle at right,hsl(${selected*29%360} 36% 29% / .6),transparent 70%),linear-gradient(135deg,#3b2c1f,#281b0f)`}}>
    <div className="titan-header"><span>{b.icon}</span><div><small>PRIMORDIAL TITAN · BIOME {selected+1}</small><h2>{b.elites[4]}</h2><p>{b.subtitle}</p></div></div>
    <div className="titan-phases">{[.75,1,1.15].map((p,i)=><div key={i}><span>PHASE {i+1}</span><b>{money(Math.round(threat*p))} POWER</b></div>)}</div>
    <div className="titan-details"><span><Swords size={15}/> Pack: {money(Math.round(packPower))} PWR</span><span><Flame size={15}/> Costs {titanStaminaCost(selected)} stamina</span><span><Crown size={15}/> {clears} victories</span></div>
    <div className="titan-status">{unlocked?(defeatedToday?"✓ Titan defeated today — returns tomorrow at 00:00 AEST":"Battle through three progressively tougher phases."):"🔒 Clear biome stage "+((selected+1)*50)+" before challenging this Titan."}</div>
    <button className="primary" disabled={!unlocked||defeatedToday||stamina.value<titanStaminaCost(selected)} onClick={()=>{const outcome=onHunt(selected);if(outcome?.ok){setResult(outcome);setWorkspace('result');}}}>{!unlocked?"BIOME LOCKED":defeatedToday?"DEFEATED TODAY":stamina.value<titanStaminaCost(selected)?"NOT ENOUGH STAMINA":"CHALLENGE THE TITAN"}<ChevronRight size={17}/></button>
   </div>
   </div><div hidden={workspace!=='mastery'}><section className="panel mastery-board"><header><Map size={19}/><div><h2>{b.name} Mastery</h2><p>{mastery.wins} victories earned in this biome</p></div></header>
   <div className="mastery-tiers">{MASTERY_TIERS.map(t=>{const claimed=mastery.claimed.includes(t.kills),ready=mastery.wins>=t.kills;return <div className="mastery-tier" key={t.kills}><span className="mastery-medal">{claimed?<CheckCircle2 size={22}/>:ready?<Trophy size={22}/>:<Lock size={18}/>}</span><div><strong>{t.label} · {t.kills} VICTORIES</strong><div className="mastery-meter"><div style={{width:Math.min(100,mastery.wins/t.kills*100)+"%"}}/></div><small>{money(t.bones)} Bones · {t.essence} Prime · {t.shards} Shards</small></div><button disabled={!ready||claimed} onClick={()=>onClaim(b.id,t.kills)}>{claimed?"CLAIMED":ready?"CLAIM":"LOCKED"}</button></div>})}</div>
   </section>
   </div></section></div>
   <p className="muted-note">Titan hunts are single-player, power-based encounters, not real-time multiplayer raids. One successful Titan clear per biome per AEST day; attempts use stamina. Each unique Titan defeated gives your active pack a permanent +1% attack aura. Progress uses your normal game save. If connected to a cloud account, check the cloud badge after making changes.</p>
 </div>;
}
