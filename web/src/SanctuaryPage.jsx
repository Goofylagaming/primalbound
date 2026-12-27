import {earnedAccolades} from "./companionChronicle.js";
import SanctuaryMissionsPanel from "./SanctuaryMissionsPanel.jsx";
import {missionAwayIds,missionSummary} from "./missionState.js";
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {PawPrint,Search,Swords,Heart,Lock,Zap,ArrowUpCircle,ChevronLeft,ChevronRight,SlidersHorizontal} from 'lucide-react';
import {money,species} from './game.js';
import {growthPercent,isPrimeActive,nextGrowthReward,MAX_GROWTH,growthCost,primeGrowthPercent,totalGrowthPercent} from './growth.js';
import {speciesIdOf} from './breeding.js';
import {SANCTUARY_FILTERS,SANCTUARY_SORTS,sanctuaryView,companionCardStats} from './sanctuaryView.js';
import PackPresetsPanel from './PackPresetsPanel.jsx';
import CreaturePortrait from './CreaturePortrait.jsx';
import './packPresets.css';
import './sanctuaryWorkspace.css';
import CompanionProfile from "./CompanionProfile.jsx";
import {companionFavourites} from './companionShortlist.js';
import './stoneWildSanctuary.css';
const SanctuaryHabitats=React.lazy(()=>import("./SanctuaryHabitats.jsx"));
export default function SanctuaryPage({save,packPower,onHabitatAssign,onTrainingProject,onProjectPractice,onTrain,onToggle,onRecruit,onPresetAction,battleActive=false,now=Date.now(),onMissionAction,initialProfileId=null,onCompanionAction,onFamily,onFavorite,onTalents,initialWorkspace="collection"}){
 // The story can point at one creature: roster:comps opens the collection with it on show.
 const [shownId]=useState(()=>save.dinos.some(d=>d.id===initialWorkspace)?initialWorkspace:null);
 useEffect(()=>{if(shownId)document.querySelector('#sanctuary-selected-companion .small-action')?.scrollIntoView({block:'center'});},[shownId]);
 const [profileId,setProfileId]=useState(initialProfileId);
 const [filter,setFilter]=useState('All'),[query,setQuery]=useState(''),[sort,setSort]=useState('Unlock order'),[page,setPage]=useState(()=>initialProfileId||shownId?sanctuaryView(save,{focusId:initialProfileId||shownId}).page:1);
 const [workspace,setWorkspace]=useState(()=>['collection','pack','missions'].includes(initialWorkspace)?initialWorkspace:'collection'),[selectedId,setSelectedId]=useState(initialProfileId||shownId),browserRef=useRef(null);
 const [favouriteBusy,setFavouriteBusy]=useState(false),[favouriteMessage,setFavouriteMessage]=useState('');
 const listRef=useRef(null),favouriteFocus=useRef(null),away=missionAwayIds(save),favourites=companionFavourites(save);
 async function favourite(id){if(favouriteBusy)return;favouriteFocus.current=id;setFavouriteBusy(true);try{setFavouriteMessage(await onFavorite(id)?'Companion favourites updated.':'Unable to change this favourite. Check the message above.');}catch{setFavouriteMessage('Unable to change this favourite. Please try again.');}finally{setFavouriteBusy(false);}}
 const view=useMemo(()=>sanctuaryView(save,{filter,query,sort,page}),[save.dinos,save.active,save.stage,save.missions,save.hatchery,filter,query,sort,page]);
 useEffect(()=>{const id=favouriteFocus.current;if(!id||favouriteBusy)return;if(filter==='Favourites'&&!companionFavourites(save).has(id))listRef.current?.focus({preventScroll:true});favouriteFocus.current=null;},[favouriteBusy,filter,save.hatchery]);
 const selected=view.items.find(row=>row.dino.id===selectedId)||view.items[0],missions=missionSummary(save,now);
 useEffect(()=>{browserRef.current?.scrollTo({top:0});},[view.page,filter,query,sort]);
 const pack=save.active.map(id=>save.dinos.find(d=>d.id===id)).filter(Boolean);
 function showCompanion(id){chooseWorkspace('collection');setFilter('All');setQuery('');setSort('Unlock order');setPage(sanctuaryView(save,{focusId:id}).page);setSelectedId(id);requestAnimationFrame(()=>document.getElementById('sanctuary-selected-companion')?.scrollIntoView({block:'start',behavior:'smooth'}));}
 function chooseWorkspace(id){setProfileId(null);setWorkspace(id);}
 function move(next){setPage(next);setSelectedId(null);listRef.current?.scrollIntoView({block:'start'});listRef.current?.focus({preventScroll:true});}
 return <div className="sanctuary-page stone-wild-sanctuary">
  <header className="wp-head"><h1>Your pack</h1><p><span>Pack power <b>{money(packPower)}</b></span><span>Owned <b>{view.owned} / {species.length}</b></span></p></header>
  <div className="wp-pack" aria-label="Active pack">{[0,1,2].map(slot=>{
   const dino=pack[slot],entry=dino&&species.find(s=>s.id===speciesIdOf(dino));
   if(!dino)return <button type="button" key={slot} className="wp-card is-empty" onClick={()=>chooseWorkspace('pack')}><PawPrint size={30}/><strong>Empty place</strong><small>Choose a dinosaur</small></button>;
   return <button type="button" key={slot} className="wp-card" aria-label={'Inspect '+(dino.name||entry?.name)} onClick={()=>showCompanion(dino.id)}><CreaturePortrait id={speciesIdOf(dino)} name={entry?.species||''} prime={isPrimeActive(dino)}/><strong>{dino.name||entry?.name}</strong><small>Level {dino.level} · {entry?.role}</small></button>;
  })}</div>
  <nav className="sw-workspaces" aria-label="Sanctuary workspaces">{[['collection','Collection'],['pack','Pack & presets'],['missions','Sanctuary missions'],['habitats','Habitats']].map(([id,label])=><button type="button" key={id} aria-pressed={workspace===id} aria-controls={'sanctuary-'+id} onClick={()=>chooseWorkspace(id)}>{label}{id==='missions'&&missions.ready.length>0?<small>{missions.ready.length} returned</small>:null}</button>)}</nav>
  {profileId&&<CompanionProfile onTrainingProject={onTrainingProject} onProjectPractice={onProjectPractice} battleActive={battleActive} key={profileId} id={profileId} save={save} onAction={onCompanionAction} onClose={()=>setProfileId(null)} onFamily={onFamily} onFavorite={onFavorite} onTalents={onTalents}/> }
  {workspace==="habitats"&&<div id="sanctuary-habitats"><React.Suspense fallback={<p role="status">Loading habitats…</p>}><SanctuaryHabitats save={save} blocked={battleActive} onAssign={onHabitatAssign} onFamily={onFamily}/></React.Suspense></div>}
  <div id="sanctuary-missions" hidden={workspace!=='missions'}><SanctuaryMissionsPanel save={save} now={now} onAction={onMissionAction} disabled={battleActive}/></div>
  <div id="sanctuary-pack" hidden={workspace!=='pack'}><PackPresetsPanel save={save} onAction={onPresetAction} onToggle={onToggle} disabled={battleActive}/></div>
  <div id="sanctuary-collection" hidden={workspace!=='collection'}>
  <section ref={listRef} className="sanctuary-collection" tabIndex={-1} aria-label="Dinosaur collection"><div className="sc-list-heading"><div><span className="op-kicker">THE LIVING BESTIARY</span><h2>Your creature gallery</h2></div><span><SlidersHorizontal size={16}/>24 creatures per page</span></div>
   <div className="sw-collection-workspace"><nav className="sc-filters sw-filters" aria-label="Collection filters">{[['Roster',['All','Owned','Active pack','Reserve','Favourites','On mission','Retired','Recruitable']],['Collections',['Expanded roster','Hybrids','Dinosaurs','Fliers','Oceans','Mammals','Deepwilds']],['Diet',['Carnivore','Herbivore','Omnivore']]].map(([label,filters])=><section key={label}><h3>{label}</h3>{filters.map(f=><button type="button" key={f} aria-pressed={filter===f} onClick={()=>{setFilter(f);setPage(1);setSelectedId(null);}}>{f}</button>)}</section>)}</nav>
   <div className="sw-browser"><div className="sc-controls"><label><span>Find a creature</span><div><Search size={16}/><input aria-label="Search dinosaurs" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);setSelectedId(null);}} placeholder="Species or companion name"/></div></label><label><span>Sort collection</span><select aria-label="Sort collection" value={sort} onChange={e=>{setSort(e.target.value);setPage(1);setSelectedId(null);}}>{SANCTUARY_SORTS.map(s=><option key={s}>{s}</option>)}</select></label></div>
   <label className="sw-mobile-filter">Collection filter<select aria-label="Collection filter" value={filter} onChange={e=>{setFilter(e.target.value);setPage(1);setSelectedId(null);}}>{SANCTUARY_FILTERS.map(f=><option key={f}>{f}</option>)}</select></label>
   <p className="cp-note">{view.favourites}/12 companion favourites · Shared with Hatchery favourite breeders. Favourites help you find companions; they add no stats or breeding bonuses.</p><p role="status">{favouriteMessage}</p>
   <div className="sc-results" role="status">Showing {view.from}–{view.to} of {view.total} creatures <span>Page {view.page} of {view.pages}</span></div>
   <div ref={browserRef} className="sw-companion-list sw-creature-gallery" aria-label="Companion browser">{view.items.map(({dino:d,species:s},index)=>{
    const duplicates=view.items.filter(row=>(row.dino.name||row.species.name)===(d.name||s.name)).length>1;
    const status=d.retired?'Retired':away.has(d.id)?'On mission':save.active.includes(d.id)?'Active pack':d.owned?'Reserve':save.stage>=s.unlock?'Available':'Locked';
    return <button type="button" key={d.id} className="sw-companion-card" data-gallery-companion-id={d.id} aria-label={'Inspect '+(d.name||s.name)+(duplicates?' · individual '+(index+1):'')} aria-pressed={selected?.dino.id===d.id} onClick={()=>setSelectedId(d.id)}>
     <span className="sw-thumbnail"><CreaturePortrait id={speciesIdOf(d)} name={s.species} prime={isPrimeActive(d)}/><span className="sw-gallery-status">{status}</span></span>
     <span className="sw-gallery-copy"><strong>{favourites.has(d.id)?'★ ':''}{d.name||s.name}</strong><small>{s.species}</small><span className="sw-gallery-traits"><span>{s.role}</span><span>{d.owned?growthPercent(d)+'% grown':'Lv '+s.unlock}</span></span></span>
    </button>;
   })}</div>
   <nav className="sc-pagination" aria-label="Collection pages"><button type="button" className="pp-button" disabled={view.page<=1} onClick={()=>move(view.page-1)}><ChevronLeft size={16}/>Previous</button><span>Page <b>{view.page}</b> / {view.pages}</span><button type="button" className="pp-button" disabled={view.page>=view.pages} onClick={()=>move(view.page+1)}>Next<ChevronRight size={16}/></button></nav>
   {selected&&<a className="sw-detail-link" href="#sanctuary-selected-companion">View selected companion →</a>}
   {!view.total&&<div className="sc-empty"><Search size={28}/><h3>No companions match these filters.</h3><p>Try a species name, a hatchling’s name or another collection filter.</p><button type="button" className="pp-button" onClick={()=>{setFilter('All');setQuery('');setPage(1);setSelectedId(null);}}>Clear filters</button></div>}
   </div><div className="sw-selected" aria-label="Selected companion">
   <div className="roster">{(selected?[selected]:[]).map(({dino:d,species:s,cost})=>{
    const stats=companionCardStats(d,save.inventory),growth=growthPercent(d),primeGrowth=primeGrowthPercent(d),totalGrowth=totalGrowthPercent(d),active=save.active.includes(d.id),next=nextGrowthReward(d);
    const personal=save.companionChronicle?.records?.[d.id],title=earnedAccolades(personal).find(a=>a.id===personal?.title);
    return <article id="sanctuary-selected-companion" aria-label={(d.name||s.name)+" companion details"} data-companion-id={d.id} className="dino-card" key={d.id}><div className="dino-art"><CreaturePortrait id={speciesIdOf(d)} name={s.species} prime={isPrimeActive(d)}/>{!d.owned&&<div className="lock-overlay"><Lock size={19}/>{save.stage>=s.unlock?'RECRUITABLE':'UNLOCK AT LV '+s.unlock}</div>}</div><div className="dino-head"><small>{s.diet.toUpperCase()} · {s.role.toUpperCase()} <i>{s.rarity.toUpperCase()}</i></small><h3>{favourites.has(d.id)?"★ ":""}{d.name||s.name}</h3>{title&&<span className="cp-title">{title.name}</span>}<p>{s.species}{d.generation?' · GEN '+d.generation:''}</p><small>{growth}% NATURAL GROWTH{primeGrowth?' · '+totalGrowth+'% TOTAL':''} {isPrimeActive(d)?' · PRIME':d.prime?' · PRIME DORMANT':''}{d.retired?' · RETIRED':away.has(d.id)?' · ON MISSION':active?' · ACTIVE':''}</small></div><div className="growth-mini"><div className="growth-mini-bar"><div style={{width:growth+'%'}}/></div><span>{d.owned&&next?'NEXT: '+next.at+'% '+next.name:growth>=100?(primeGrowth?primeGrowth+'% PRIME GROWTH · '+totalGrowth+'% TOTAL':'FULLY GROWN · PRIME GROWTH AVAILABLE'):'GROW TO UNLOCK BOOSTS'}</span></div><div className="skill"><Zap size={14}/><span><b>{s.ability}</b><small>{s.skill.toUpperCase()} SPECIALITY</small></span></div><div className="stats-row"><span><Swords size={14}/> ATK {money(stats.attack)}</span><span><Heart size={14}/> HP {money(stats.hp)}</span></div>{d.owned?<><button type="button" className="cp-record-link" aria-pressed={favourites.has(d.id)} disabled={favouriteBusy} aria-label={"Favourite "+(d.name||s.name)} onClick={()=>favourite(d.id)}>{favourites.has(d.id)?"★ Remove favourite":"☆ Mark favourite"}</button><button type="button" className="cp-record-link" onClick={event=>{event.currentTarget.focus();setProfileId(d.id);}} aria-label={'View '+(d.name||s.name)+' companion record'}>View companion record</button><button type="button" disabled={growth>=MAX_GROWTH} onClick={()=>onTrain(d.id)} className="small-action"><ArrowUpCircle size={15}/>{growth>=MAX_GROWTH?'100% · FULLY GROWN':'GROW +1% · '+money(growthCost(d))+' BONES'}</button><button type="button" disabled={d.retired||battleActive||away.has(d.id)||active&&save.active.length===1||!active&&save.active.length>=3} onClick={()=>onToggle(d.id)} className={'lineup '+(active?'in-party':'')}>{d.retired?'RETIRED · OPEN RECORD TO RETURN':away.has(d.id)?'AWAY · SANCTUARY MISSION':active?'✓ IN BATTLE PARTY':save.active.length>=3?'PACK FULL · REMOVE ONE ABOVE':'+ ADD TO BATTLE PARTY'}</button></>:<button type="button" onClick={()=>onRecruit(d.id)} disabled={save.stage<s.unlock} className="small-action">{save.stage>=s.unlock?s.group==='Hybrids'?'EVOLVE IN DNA LAB':'RECRUIT · '+money(cost)+' BONES':'REACH LEVEL '+s.unlock}</button>}</article>;
   })}</div>
   {!selected&&<p className="sw-no-selection">Choose a matching companion to inspect.</p>}</div></div>

  </section></div>
 </div>;
}
