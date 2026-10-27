import EquipmentBuildPanel from './EquipmentBuildPanel.jsx';
import "./bulkControls.css";
import React,{useMemo,useState} from "react";
import {Backpack,Shield,Swords,Coins,Pickaxe,Star,ArrowUpCircle,Trash2,ChevronRight,CheckCircle2,Lock,Unlock,Layers,BookOpen} from "lucide-react";
import {species,art,encounters,money,speciesForDino} from "./game.js";
import {EQUIPMENT_SLOTS,GEAR_MAX_LEVEL,gearUpgradeCost,inventoryCapacity,gearDefinition,itemNumbers,RARITY_COLOUR,equippedItems,equipmentStats,compareGear} from "./equipment.js";
import {salvageValue} from "./gearSalvage.js";
import GearBreakdown from "./GearBreakdown.jsx";
import {EQUIPMENT_SETS,setDefinition} from "./equipmentSets.js";
import {SetLoadout,GearComparison,SetFieldGuide} from "./EquipmentSetsUI.jsx";
import {growthPercent} from "./growth.js";
import {armouryLoadoutView} from "./armouryLoadout.js";
import {GEAR_QUICK_GUIDE} from "./gearQuickGuide.js";
import "./gearQuickGuide.css";
import SpeciesArtwork from "./SpeciesArtwork.jsx";
import {creatureArtworkSources} from "./creatureArtwork.js";

function DinoArt({id,name}){const [broken,setBroken]=useState(false);const image=creatureArtworkSources(id,art);return <div className="gear-dino-portrait">{image&&!broken?<SpeciesArtwork id={id} name={name} onError={()=>setBroken(true)}/>:<span>🦖</span>}</div>}
export default function EquipmentPage({save,onBuildAction,battleActive=false,onEquip,onAutoEquip,onUnequip,onUpgrade,onSalvage,onSetLock,onFindBoss,onNavigate,onOpenWorkshop}){
 const [dinoId,setDinoId]=useState(save.active?.[0]||"rex");
 const [loadoutId,setLoadoutId]=useState("active");
 const [reserveQuery,setReserveQuery]=useState("");
 const [slot,setSlot]=useState("All");
 const [sort,setSort]=useState("Rarity");
 const [confirmId,setConfirmId]=useState(null);
 const [view,setView]=useState("inventory");
 const [setFilter,setSetFilter]=useState("All");
 const [query,setQuery]=useState("");
 const [replaceId,setReplaceId]=useState(null);
 const owned=save.dinos.filter(x=>x.owned);
 const loadout=useMemo(()=>armouryLoadoutView(save,loadoutId),[save,loadoutId]);
 const dino=owned.find(x=>x.id===dinoId)||loadout.members[0]||owned[0];
 const def=dino&&speciesForDino(dino);
 const selectedInLoadout=!!dino&&loadout.members.some(member=>member.id===dino.id);
 const reserveRows=loadout.reserves.filter(({dino:reserve})=>{
  const entry=speciesForDino(reserve),needle=reserveQuery.trim().toLowerCase();
  return !needle||(reserve.name||entry?.name||"").toLowerCase().includes(needle)||(entry?.species||"").toLowerCase().includes(needle);
 });
 function chooseLoadout(nextId){
  const next=armouryLoadoutView(save,nextId);
  setLoadoutId(next.selected.id);
  if(next.members[0])setDinoId(next.members[0].id);
  setConfirmId(null);setReplaceId(null);
 }
 const worn=dino?equippedItems(dino.id,save.inventory):[];
 const bonuses=dino?equipmentStats(dino.id,save.inventory):{attack:0,hp:0};
 const equippedBy=Object.fromEntries(Object.entries(save.inventory?.equipped||{}).flatMap(([owner,slots])=>Object.values(slots).map(uid=>[uid,owner])));
 const rarityRank={Legendary:4,Epic:3,Rare:2,Common:1};
 const gear=useMemo(()=>{
   const filtered=(save.inventory?.items||[]).filter(x=>{const d=gearDefinition(x.baseId);return d&&(slot==="All"||d.slot===slot)&&(setFilter==="All"||setFilter==="None"&&!d.setId||d.setId===setFilter)&&d.name.toLowerCase().includes(query.trim().toLowerCase());});
   return filtered.slice().sort((a,b)=>{
    const da=gearDefinition(a.baseId),db=gearDefinition(b.baseId);
    return sort==="Rarity"?rarityRank[db.rarity]-rarityRank[da.rarity]||b.level-a.level:
      sort==="Power"?(itemNumbers(b).attack+itemNumbers(b).hp/5)-(itemNumbers(a).attack+itemNumbers(a).hp/5):
      b.obtainedAt-a.obtainedAt;
   });
 },[save.inventory,slot,sort,setFilter,query]);
 return <div className="equipment-page">
  <div className="page-title"><span>YOUR ARMOURY · COLLECTION</span><h1>EQUIPMENT & INVENTORY</h1><p>Find gear in the wild, repeat cleared stages for loot, upgrade equipment and customise your dinosaurs. Break down unwanted gear to free space and recover Bones and Stone.</p></div>
  <details className="gear-quick-guide"><summary><BookOpen size={17}/>How to get better gear<small>{GEAR_QUICK_GUIDE.length} quick steps</small></summary><div className="gear-quick-guide-grid">{GEAR_QUICK_GUIDE.map((step,index)=><article className="gear-quick-guide-step" key={step.id}><span>{index+1}</span><div><strong>{step.title}</strong><p>{step.text}</p></div></article>)}</div><div className="gear-quick-guide-actions"><button type="button" onClick={()=>onFindBoss?.(Math.min(save.stage,encounters.length))}><Swords size={14}/>FIGHT CURRENT STAGE</button><button type="button" onClick={()=>setView('sets')}><BookOpen size={14}/>OPEN SET FIELD GUIDE</button><button type="button" onClick={()=>onOpenWorkshop?.()}><Pickaxe size={14}/>OPEN WORKSHOP</button><button type="button" onClick={()=>setView('inventory')}><Backpack size={14}/>VIEW INVENTORY</button></div></details>
  <section className="gear-dashboard">
   <div><Backpack size={22}/><strong>{save.inventory?.items.length||0}/{inventoryCapacity(save)}</strong><small>ITEM SLOTS</small></div>
   <div><Star size={22}/><strong>{save.inventory?.items.filter(x=>gearDefinition(x.baseId)?.rarity==="Epic"||gearDefinition(x.baseId)?.rarity==="Legendary").length||0}</strong><small>RARE FINDS</small></div>
   <div><Swords size={22}/><strong>+{money(bonuses.attack)}</strong><small>SELECTED DINO ATK</small></div>
   <div><Shield size={22}/><strong>+{money(bonuses.hp)}</strong><small>SELECTED DINO HP</small></div>
  </section>
  <div className="es-tabs" aria-label="Armoury views"><button aria-pressed={view==="inventory"} onClick={()=>setView("inventory")}><Backpack size={17}/>Loadout & Inventory</button><button aria-pressed={view==="sets"} onClick={()=>setView("sets")}><BookOpen size={17}/>Set Field Guide</button></div>
  {view==="sets"?<SetFieldGuide save={save} dinoId={dino?.id} onFindBoss={onFindBoss} onSelectDino={id=>{setDinoId(id);setReplaceId(null);setConfirmId(null);}}/>:<>
  <GearBreakdown save={save} onSalvage={onSalvage}/>
  <EquipmentBuildPanel key={loadout.selected.id} save={save} crew={loadout.members.map(d=>d.id)} onAction={onBuildAction} battleActive={battleActive}/>
  <div className="gear-layout">
   <section className="panel gear-loadout">
    <div className="gear-auto-head"><h2>DINOSAUR LOADOUT</h2><span><Swords size={12}/> BEST AVAILABLE GEAR</span></div>
    <div className="gear-pack-toolbar">
      <div><small>ARMOURY LOADOUT VIEW</small><strong>{loadout.selected.name}</strong><p>Show the three companions you are working on, then keep the rest of your Sanctuary compact below.</p></div>
      <label>Loadout group<select aria-label="Choose Armoury loadout group" value={loadout.selected.id} onChange={e=>chooseLoadout(e.target.value)}>{loadout.options.map(option=><option key={option.id} value={option.id} disabled={!option.members.length}>{option.name}{option.current&&option.id!=="active"?" · active":""}{option.missing.length?" · missing companion":""}</option>)}</select></label>
    </div>
    <div className="gear-pack-cards" aria-label="Displayed Armoury loadout">{loadout.members.map(member=>{const e=speciesForDino(member),memberGrowth=growthPercent(member);return <button type="button" key={member.id} className={"gear-pack-card"+(dino?.id===member.id?" selected":"")} onClick={()=>{setDinoId(member.id);setConfirmId(null);setReplaceId(null);}}>
      <div className="gear-pack-photo"><DinoArt id={member.speciesId||member.id} name={e.species}/><span>{memberGrowth}% GROWTH</span></div>
      <div className="gear-pack-card-name"><strong>{member.name||e.name}</strong><small>{e.species} · LV {member.level}</small></div>
      <div className="gear-pack-slots">{EQUIPMENT_SLOTS.map(sl=>{const uid=save.inventory?.equipped?.[member.id]?.[sl.id],item=save.inventory?.items?.find(x=>x.uid===uid),entry=item&&gearDefinition(item.baseId);return <span key={sl.id} className={entry?"filled":""} title={entry?entry.name:sl.label+" empty"}>{entry?.icon||sl.icon}</span>})}</div>
     </button>})}{Array.from({length:Math.max(0,3-loadout.members.length)},(_,i)=><div className="gear-pack-empty" key={"empty-"+i}><span>＋</span><small>EMPTY LOADOUT SLOT</small></div>)}</div>
    <div className="gear-reserve-picker">
      <div className="gear-reserve-head"><div><small>OTHER DINOSAURS</small><strong>{loadout.reserves.length} outside this loadout</strong></div><input aria-label="Search other dinosaurs" value={reserveQuery} onChange={e=>setReserveQuery(e.target.value)} placeholder="Find a dinosaur…"/></div>
      <div className="gear-reserve-list">{reserveRows.map(({dino:reserve,away,equipped})=>{const e=speciesForDino(reserve);return <button type="button" key={reserve.id} className={dino?.id===reserve.id?"selected":""} onClick={()=>{setDinoId(reserve.id);setConfirmId(null);setReplaceId(null);}}><span><strong>{reserve.name||e.name}</strong><small>{e.species}</small></span><b>{growthPercent(reserve)}%</b><em>LV {reserve.level}</em><i>{equipped}/3 gear{away?" · ON MISSION":""}</i></button>})}{!reserveRows.length&&<p>No other dinosaurs match this search.</p>}</div>
    </div>
    {dino&&<><div className="gear-auto-actions"><button onClick={()=>onAutoEquip([dino.id])}><ArrowUpCircle size={16}/> AUTO EQUIP SELECTED</button><button onClick={()=>onAutoEquip(loadout.members.map(member=>member.id))} disabled={!loadout.members.length}><Swords size={16}/> AUTO EQUIP DISPLAYED PACK</button></div><p className="gear-auto-note">The displayed pack is only an Armoury view. Choosing a saved pack here does not switch your battle party. Auto-equip can improve the displayed companions without taking another dinosaur’s gear or breaking active set bonuses.</p><div className="gear-selected-strip"><span>{selectedInLoadout?"MANAGING LOADOUT COMPANION":"INSPECTING RESERVE"}</span><strong>{dino.name||def.name}</strong><small>{def.species} · LV {dino.level} · {growthPercent(dino)}% growth · {dino.prime?"PRIME":"STANDARD"}</small></div>
      <div className="gear-equipped">{EQUIPMENT_SLOTS.map(sl=>{
        const uid=save.inventory?.equipped?.[dino.id]?.[sl.id];
        const item=save.inventory?.items?.find(x=>x.uid===uid);
        const entry=item&&gearDefinition(item.baseId);
        const stats=item&&itemNumbers(item);
        return <div key={sl.id} className="gear-equipped-slot"><span className="slot-symbol">{entry?.icon||sl.icon}</span><div><small>{sl.label.toUpperCase()}</small><strong>{entry?entry.name:"Empty slot"}</strong>{entry&&<em>LV {item.level} · +{stats.attack} ATK · +{stats.hp} HP</em>}</div>{entry?<button onClick={()=>onUnequip(dino.id,sl.id)}>REMOVE</button>:<span className="empty-slot">—</span>}</div>
       })}</div>
      <SetLoadout dinoId={dino.id} inventory={save.inventory}/>
      <p className="muted-note">Items cannot be equipped on more than one dinosaur simultaneously. Unequip them before switching owners. Locked gear is protected from breakdown, even when unequipped.</p>
     </>}
   </section>
   <section className="panel gear-bag">
     <div className="gear-bag-head"><div><h2>YOUR INVENTORY</h2><p>{gear.length} items shown · {save.idle.stones||0} Stone available for forging</p></div><div className="gear-sort"><label>Sort <select value={sort} onChange={e=>setSort(e.target.value)}><option>Rarity</option><option>Power</option><option>Newest</option></select></label></div></div>
     <div className="gear-filters">{["All",...EQUIPMENT_SLOTS.map(s=>s.id)].map(f=><button key={f} className={slot===f?"active":""} onClick={()=>setSlot(f)}>{f==="All"?"All Gear":EQUIPMENT_SLOTS.find(s=>s.id===f)?.label}</button>)}</div>
     <div className="es-filter"><label>Equipment name<input aria-label="Search equipment" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search your gear…"/></label><label>Set filter<select aria-label="Filter equipment set" value={setFilter} onChange={e=>setSetFilter(e.target.value)}><option value="All">All equipment</option><option value="None">Non-set equipment</option>{EQUIPMENT_SETS.map(set=><option key={set.id} value={set.id}>{set.name}</option>)}</select></label></div>
     {!gear.length&&<div className="empty-inventory"><Backpack size={32}/><h3>No equipment in this category</h3><p>Defeat campaign enemies, sweep cleared stages or conquer dungeons to discover loot.</p></div>}
     <div className="gear-grid">{gear.map(item=>{
      const entry=gearDefinition(item.baseId),stats=itemNumbers(item),owner=equippedBy[item.uid],isOnSelected=owner===dino?.id;
      const cost=gearUpgradeCost(item.level),returns=salvageValue(item,entry);
      const comparison=dino?compareGear(save,dino.id,item.uid):null,losesSet=!!comparison?.lost?.length;
      return <article key={item.uid} className="gear-card" style={{borderColor:RARITY_COLOUR[entry.rarity]+"75"}}>
        <div className="gear-lock-row"><button type="button" className={item.locked?"gear-lock is-locked":"gear-lock"} aria-pressed={item.locked===true} aria-label={(item.locked?"Unlock ":"Lock ")+entry.name} onClick={()=>{onSetLock?.(item.uid,!item.locked);setConfirmId(null);}}>{item.locked?<Lock size={14}/>:<Unlock size={14}/>} {item.locked?"LOCKED":"PROTECT ITEM"}</button></div>
        <div className="gear-card-top"><span className="gear-item-icon">{entry.icon}</span><div><small style={{color:RARITY_COLOUR[entry.rarity]}}>{entry.rarity.toUpperCase()} · LEVEL {item.level}</small><h3>{entry.name}</h3><small>{EQUIPMENT_SLOTS.find(s=>s.id===entry.slot)?.label}</small></div></div>
        <p>{entry.description}</p>
        {entry.setId&&<div className="es-item-tag"><Layers size={13}/>{setDefinition(entry.setId)?.name} · Expedition {entry.expeditionTier}</div>}
        {dino&&<GearComparison save={save} dinoId={dino.id} item={item}/>}
        <div className="gear-stat-badges"><span><Swords size={13}/> +{stats.attack} ATK</span><span><Shield size={13}/> +{stats.hp} HP</span></div>
        {owner&&<div className="gear-owner"><CheckCircle2 size={13}/> {owner===dino?.id?"Equipped on selected dinosaur":"Equipped on "+(save.dinos.find(d=>d.id===owner)?.name||speciesForDino(save.dinos.find(d=>d.id===owner))?.name||owner)}</div>}
        <div className="gear-actions"><button onClick={()=>losesSet?setReplaceId(item.uid):onEquip(dino.id,item.uid)} disabled={!dino||!!owner||isOnSelected}>{isOnSelected?"EQUIPPED":owner?"IN USE":losesSet?"REPLACE · SET LOSS":"EQUIP"} <ChevronRight size={13}/></button><button onClick={()=>onUpgrade(item.uid)} disabled={!cost} title={cost?"Upgrade costs "+cost.bones+" Bones and "+cost.stones+" Stone":"Equipment has reached the level cap"}><ArrowUpCircle size={14}/> {!cost?"MAX":"UPGRADE"}</button></div>
        {replaceId===item.uid&&!owner&&<div className="es-replace-confirm" aria-label="Confirm set-breaking replacement"><p>This replacement {losesSet?"removes "+comparison.lost.map(b=>b.name+" "+b.pieces+"-piece").join(" and "):"changes your loadout"}. The removed item stays in your inventory.</p><button onClick={()=>setReplaceId(null)}>Cancel</button><button onClick={()=>{onEquip(dino.id,item.uid);setReplaceId(null);}}>Confirm replacement</button></div>}
        <div className="gear-footer"><small>{!cost?"MAX LEVEL":cost.bones+" Bones + "+cost.stones+" Stone to upgrade"}</small></div>
        <div className="gear-single-breakdown"><small>{item.locked?"Locked: protected from breakdown.":owner?"Unequip to break down this item.":returns?"Breakdown: +"+money(returns.bones)+" Bones + "+returns.stones+" Stone · frees 1 slot":"Invalid item data"}</small>
        {confirmId===item.uid?<><span className="gear-single-breakdown-warning">Permanently remove {entry.rarity} {entry.name}?</span><div className="gear-single-breakdown-actions"><button type="button" onClick={()=>setConfirmId(null)}>CANCEL</button><button type="button" className="confirm-salvage" onClick={()=>{onSalvage(item.uid);setConfirmId(null)}} disabled={!!owner||item.locked===true||!returns}>CONFIRM BREAKDOWN</button></div></>:
        <button type="button" className="gear-salvage" disabled={!!owner||item.locked===true||!returns} onClick={()=>setConfirmId(item.uid)}><Trash2 size={12}/> BREAK DOWN</button>}</div>
       </article>})}</div>
   </section>
  </div>
  </>}
  <p className="muted-note">Equipment changes use the same game save as your dinosaur progress. If you use a Primalbound cloud account, confirm the cloud badge after making changes.</p>
 </div>;
}
