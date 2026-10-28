import {earnedAccolades} from "./companionChronicle.js";
import SanctuaryMissionsPanel from "./SanctuaryMissionsPanel.jsx";
import {missionAwayIds} from "./sanctuaryMissions.js";
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Search,Swords,Heart,Lock,Zap,ArrowUpCircle,ChevronLeft,ChevronRight,SlidersHorizontal} from 'lucide-react';
import {money,species} from './game.js';
import {growthPercent,isPrimeActive,nextGrowthReward,MAX_GROWTH,growthCost,primeGrowthPercent,totalGrowthPercent} from './growth.js';
import {speciesIdOf} from './breeding.js';
import {SANCTUARY_FILTERS,SANCTUARY_SORTS,sanctuaryView,companionCardStats} from './sanctuaryView.js';
import PackPresetsPanel from './PackPresetsPanel.jsx';
import CreaturePortrait from './CreaturePortrait.jsx';
import './packPresets.css';
import CompanionProfile from "./CompanionProfile.jsx";
import {companionFavourites} from './companionShortlist.js';
export default function SanctuaryPage({save,packPower,onTrain,onToggle,onRecruit,onPresetAction,battleActive=false,now=Date.now(),onMissionAction,initialProfileId=null,onCompanionAction,onFamily,onFavorite,onTalents}){
 const [profileId,setProfileId]=useState(initialProfileId);
 const [filter,setFilter]=useState('All'),[query,setQuery]=useState(''),[sort,setSort]=useState('Unlock order'),[page,setPage]=useState(1);
 const [favouriteBusy,setFavouriteBusy]=useState(false),[favouriteMessage,setFavouriteMessage]=useState('');
 const listRef=useRef(null),favouriteFocus=useRef(null),away=missionAwayIds(save),favourites=companionFavourites(save);
 async function favourite(id){if(favouriteBusy)return;favouriteFocus.current=id;setFavouriteBusy(true);try{setFavouriteMessage(await onFavorite(id)?'Companion favourites updated.':'Unable to change this favourite. Check the message above.');}catch{setFavouriteMessage('Unable to change this favourite. Please try again.');}finally{setFavouriteBusy(false);}}
 const view=useMemo(()=>sanctuaryView(save,{filter,query,sort,page}),[save.dinos,save.active,save.stage,save.missions,save.hatchery,filter,query,sort,page]);
 useEffect(()=>{const id=favouriteFocus.current;if(!id||favouriteBusy)return;if(filter==='Favourites'&&!companionFavourites(save).has(id))listRef.current?.focus({preventScroll:true});favouriteFocus.current=null;},[favouriteBusy,filter,save.hatchery]);
 function move(next){setPage(next);listRef.current?.scrollIntoView({block:'start'});listRef.current?.focus({preventScroll:true});}
 return <div className="sanctuary-page"><div className="page-title"><span>THE SANCTUARY · YOUR COMPANIONS</span><h1>Build the pack you need.</h1><p>Find a companion, prepare a team and return to the wilds. Your saved packs travel with your game save.</p></div>
  <div className="stats"><div><b>{view.owned}</b><small>CREATURES OWNED · {species.length} SPECIES</small></div><div><b>{save.active.length}/3</b><small>ACTIVE PARTY</small></div><div><b>{money(packPower)}</b><small>PACK POWER</small></div></div>
  {profileId&&<CompanionProfile battleActive={battleActive} key={profileId} id={profileId} save={save} onAction={onCompanionAction} onClose={()=>setProfileId(null)} onFamily={onFamily} onFavorite={onFavorite} onTalents={onTalents}/> }
  <SanctuaryMissionsPanel save={save} now={now} onAction={onMissionAction} disabled={battleActive}/>
  <PackPresetsPanel save={save} onAction={onPresetAction} onToggle={onToggle} disabled={battleActive}/>
  <section ref={listRef} className="sanctuary-collection" tabIndex={-1} aria-label="Dinosaur collection"><div className="sc-list-heading"><div><span className="op-kicker">THE LIVING BESTIARY</span><h2>Find your next companion.</h2></div><span><SlidersHorizontal size={16}/>24 creatures per page</span></div>
   <div className="sc-controls"><label><span>Find a creature</span><div><Search size={16}/><input aria-label="Search dinosaurs" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}} placeholder="Species or companion name"/></div></label><label><span>Sort collection</span><select aria-label="Sort collection" value={sort} onChange={e=>{setSort(e.target.value);setPage(1);}}>{SANCTUARY_SORTS.map(s=><option key={s}>{s}</option>)}</select></label></div>
   <div className="sc-filters" aria-label="Collection filters">{SANCTUARY_FILTERS.map(f=><button type="button" key={f} aria-pressed={filter===f} onClick={()=>{setFilter(f);setPage(1);}}>{f}</button>)}</div>
   <p className="cp-note">{view.favourites}/12 companion favourites · Shared with Hatchery favourite breeders. Favourites help you find companions; they add no stats or breeding bonuses.</p><p role="status">{favouriteMessage}</p>
   <div className="sc-results" role="status">Showing {view.from}–{view.to} of {view.total} creatures <span>Page {view.page} of {view.pages}</span></div>
   <div className="roster">{view.items.map(({dino:d,species:s,cost})=>{
    const stats=companionCardStats(d,save.inventory),growth=growthPercent(d),primeGrowth=primeGrowthPercent(d),totalGrowth=totalGrowthPercent(d),active=save.active.includes(d.id),next=nextGrowthReward(d);
    const personal=save.companionChronicle?.records?.[d.id],title=earnedAccolades(personal).find(a=>a.id===personal?.title);
    return <article className="dino-card" key={d.id}><div className="dino-art"><CreaturePortrait id={speciesIdOf(d)} name={s.species} prime={isPrimeActive(d)}/>{!d.owned&&<div className="lock-overlay"><Lock size={19}/>{save.stage>=s.unlock?'RECRUITABLE':'UNLOCK AT LV '+s.unlock}</div>}</div><div className="dino-head"><small>{s.diet.toUpperCase()} · {s.role.toUpperCase()} <i>{s.rarity.toUpperCase()}</i></small><h3>{favourites.has(d.id)?"★ ":""}{d.name||s.name}</h3>{title&&<span className="cp-title">{title.name}</span>}<p>{s.species}{d.generation?' · GEN '+d.generation:''}</p><small>{growth}% NATURAL GROWTH{primeGrowth?' · '+totalGrowth+'% TOTAL':''} {isPrimeActive(d)?' · PRIME':d.prime?' · PRIME DORMANT':''}{away.has(d.id)?' · ON MISSION':active?' · ACTIVE':''}</small></div><div className="growth-mini"><div className="growth-mini-bar"><div style={{width:growth+'%'}}/></div><span>{d.owned&&next?'NEXT: '+next.at+'% '+next.name:growth>=100?(primeGrowth?primeGrowth+'% PRIME GROWTH · '+totalGrowth+'% TOTAL':'FULLY GROWN · PRIME GROWTH AVAILABLE'):'GROW TO UNLOCK BOOSTS'}</span></div><div className="skill"><Zap size={14}/><span><b>{s.ability}</b><small>{s.skill.toUpperCase()} SPECIALITY</small></span></div><div className="stats-row"><span><Swords size={14}/> ATK {money(stats.attack)}</span><span><Heart size={14}/> HP {money(stats.hp)}</span></div>{d.owned?<><button type="button" className="cp-record-link" aria-pressed={favourites.has(d.id)} disabled={favouriteBusy} aria-label={"Favourite "+(d.name||s.name)} onClick={()=>favourite(d.id)}>{favourites.has(d.id)?"★ Remove favourite":"☆ Mark favourite"}</button><button type="button" className="cp-record-link" onClick={()=>setProfileId(d.id)} aria-label={'View '+(d.name||s.name)+' companion record'}>View companion record</button><button type="button" disabled={growth>=MAX_GROWTH} onClick={()=>onTrain(d.id)} className="small-action"><ArrowUpCircle size={15}/>{growth>=MAX_GROWTH?'100% · FULLY GROWN':'GROW +1% · '+money(growthCost(d))+' BONES'}</button><button type="button" disabled={battleActive||away.has(d.id)||active&&save.active.length===1||!active&&save.active.length>=3} onClick={()=>onToggle(d.id)} className={'lineup '+(active?'in-party':'')}>{away.has(d.id)?'AWAY · SANCTUARY MISSION':active?'✓ IN BATTLE PARTY':save.active.length>=3?'PACK FULL · REMOVE ONE ABOVE':'+ ADD TO BATTLE PARTY'}</button></>:<button type="button" onClick={()=>onRecruit(d.id)} disabled={save.stage<s.unlock} className="small-action">{save.stage>=s.unlock?s.group==='Hybrids'?'EVOLVE IN DNA LAB':'RECRUIT · '+money(cost)+' BONES':'REACH LEVEL '+s.unlock}</button>}</article>;
   })}</div>
   {!view.total&&<div className="sc-empty"><Search size={28}/><h3>No companions match these filters.</h3><p>Try a species name, a hatchling’s name or another collection filter.</p><button type="button" className="pp-button" onClick={()=>{setFilter('All');setQuery('');setPage(1);}}>Clear filters</button></div>}
   <nav className="sc-pagination" aria-label="Collection pages"><button type="button" className="pp-button" disabled={view.page<=1} onClick={()=>move(view.page-1)}><ChevronLeft size={16}/>Previous</button><span>Page <b>{view.page}</b> / {view.pages}</span><button type="button" className="pp-button" disabled={view.page>=view.pages} onClick={()=>move(view.page+1)}>Next<ChevronRight size={16}/></button></nav>
  </section>
 </div>;
}
