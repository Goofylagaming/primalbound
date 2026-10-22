import "./bulkControls.css";
import React,{useMemo,useState} from "react";
import {Backpack,Shield,Swords,Coins,Pickaxe,Star,ArrowUpCircle,Trash2,ChevronRight,CheckCircle2,Lock,Unlock,Layers,BookOpen} from "lucide-react";
import {species,art,money,speciesForDino} from "./game.js";
import {EQUIPMENT_SLOTS,inventoryCapacity,gearDefinition,itemNumbers,RARITY_COLOUR,equippedItems,equipmentStats,compareGear} from "./equipment.js";
import {salvageValue} from "./gearSalvage.js";
import GearBreakdown from "./GearBreakdown.jsx";
import {EQUIPMENT_SETS,setDefinition} from "./equipmentSets.js";
import {SetLoadout,GearComparison,SetFieldGuide} from "./EquipmentSetsUI.jsx";

function DinoArt({id,name}){const [broken,setBroken]=useState(false);const img=art.creature[id];return <div className="gear-dino-portrait">{img&&!broken?<img loading="lazy" src={img} alt={name} onError={()=>setBroken(true)}/>:<span>🦖</span>}</div>}
export default function EquipmentPage({save,onEquip,onAutoEquip,onUnequip,onUpgrade,onSalvage,onSetLock,onFindBoss}){
 const [dinoId,setDinoId]=useState(save.active?.[0]||"rex");
 const [slot,setSlot]=useState("All");
 const [sort,setSort]=useState("Rarity");
 const [confirmId,setConfirmId]=useState(null);
 const [view,setView]=useState("inventory");
 const [setFilter,setSetFilter]=useState("All");
 const [query,setQuery]=useState("");
 const [replaceId,setReplaceId]=useState(null);
 const owned=save.dinos.filter(x=>x.owned);
 const dino=owned.find(x=>x.id===dinoId)||owned[0];
 const def=dino&&speciesForDino(dino);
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
  <section className="gear-dashboard">
   <div><Backpack size={22}/><strong>{save.inventory?.items.length||0}/{inventoryCapacity(save)}</strong><small>ITEM SLOTS</small></div>
   <div><Star size={22}/><strong>{save.inventory?.items.filter(x=>gearDefinition(x.baseId)?.rarity==="Epic"||gearDefinition(x.baseId)?.rarity==="Legendary").length||0}</strong><small>RARE FINDS</small></div>
   <div><Swords size={22}/><strong>+{money(bonuses.attack)}</strong><small>SELECTED DINO ATK</small></div>
   <div><Shield size={22}/><strong>+{money(bonuses.hp)}</strong><small>SELECTED DINO HP</small></div>
  </section>
  <div className="es-tabs" aria-label="Armoury views"><button aria-pressed={view==="inventory"} onClick={()=>setView("inventory")}><Backpack size={17}/>Loadout & Inventory</button><button aria-pressed={view==="sets"} onClick={()=>setView("sets")}><BookOpen size={17}/>Set Field Guide</button></div>
  {view==="sets"?<SetFieldGuide save={save} dinoId={dino?.id} onFindBoss={onFindBoss} onSelectDino={id=>{setDinoId(id);setReplaceId(null);setConfirmId(null);}}/>:<>
  <GearBreakdown save={save} onSalvage={onSalvage}/>
  <div className="gear-layout">
   <section className="panel gear-loadout">
    <div className="gear-auto-head"><h2>DINOSAUR LOADOUT</h2><span><Swords size={12}/> BEST AVAILABLE GEAR</span></div>
    <div className="gear-dino-selector">{owned.map(d=>{const e=speciesForDino(d);return <button key={d.id} className={dino?.id===d.id?"selected":""} onClick={()=>{setDinoId(d.id);setConfirmId(null);setReplaceId(null)}}><DinoArt id={d.speciesId||d.id} name={e.species}/><span>{d.name||e.name}</span></button>})}</div>
    {dino&&<><div className="gear-auto-actions"><button onClick={()=>onAutoEquip([dino.id])}><ArrowUpCircle size={16}/> AUTO EQUIP SELECTED</button><button onClick={()=>onAutoEquip(save.active)}><Swords size={16}/> AUTO EQUIP PARTY</button></div><p className="gear-auto-note">Improves equipment Attack + Health/5 without breaking active set bonuses or taking another dinosaur’s gear. New sets can be assembled manually; special effects are not scored as raw stats.</p><div className="gear-hero"><DinoArt id={dino.speciesId||dino.id} name={def.species}/><div><h3>{dino.name||def.name}</h3><span>{def.species}</span><small>LV {dino.level} · {dino.prime?"PRIME":"STANDARD"}</small></div></div>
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
      const cost={bones:120*item.level,stone:3*item.level},returns=salvageValue(item,entry);
      const comparison=dino?compareGear(save,dino.id,item.uid):null,losesSet=!!comparison?.lost?.length;
      return <article key={item.uid} className="gear-card" style={{borderColor:RARITY_COLOUR[entry.rarity]+"75"}}>
        <div className="gear-lock-row"><button type="button" className={item.locked?"gear-lock is-locked":"gear-lock"} aria-pressed={item.locked===true} aria-label={(item.locked?"Unlock ":"Lock ")+entry.name} onClick={()=>{onSetLock?.(item.uid,!item.locked);setConfirmId(null);}}>{item.locked?<Lock size={14}/>:<Unlock size={14}/>} {item.locked?"LOCKED":"PROTECT ITEM"}</button></div>
        <div className="gear-card-top"><span className="gear-item-icon">{entry.icon}</span><div><small style={{color:RARITY_COLOUR[entry.rarity]}}>{entry.rarity.toUpperCase()} · LEVEL {item.level}</small><h3>{entry.name}</h3><small>{EQUIPMENT_SLOTS.find(s=>s.id===entry.slot)?.label}</small></div></div>
        <p>{entry.description}</p>
        {entry.setId&&<div className="es-item-tag"><Layers size={13}/>{setDefinition(entry.setId)?.name} · Expedition {entry.expeditionTier}</div>}
        {dino&&<GearComparison save={save} dinoId={dino.id} item={item}/>}
        <div className="gear-stat-badges"><span><Swords size={13}/> +{stats.attack} ATK</span><span><Shield size={13}/> +{stats.hp} HP</span></div>
        {owner&&<div className="gear-owner"><CheckCircle2 size={13}/> {owner===dino?.id?"Equipped on selected dinosaur":"Equipped on "+(save.dinos.find(d=>d.id===owner)?.name||speciesForDino(save.dinos.find(d=>d.id===owner))?.name||owner)}</div>}
        <div className="gear-actions"><button onClick={()=>losesSet?setReplaceId(item.uid):onEquip(dino.id,item.uid)} disabled={!dino||!!owner||isOnSelected}>{isOnSelected?"EQUIPPED":owner?"IN USE":losesSet?"REPLACE · SET LOSS":"EQUIP"} <ChevronRight size={13}/></button><button onClick={()=>onUpgrade(item.uid)} disabled={item.level>=10} title={"Upgrade costs "+cost.bones+" Bones and "+cost.stone+" Stone"}><ArrowUpCircle size={14}/> {item.level>=10?"MAX":"UPGRADE"}</button></div>
        {replaceId===item.uid&&!owner&&<div className="es-replace-confirm" aria-label="Confirm set-breaking replacement"><p>This replacement {losesSet?"removes "+comparison.lost.map(b=>b.name+" "+b.pieces+"-piece").join(" and "):"changes your loadout"}. The removed item stays in your inventory.</p><button onClick={()=>setReplaceId(null)}>Cancel</button><button onClick={()=>{onEquip(dino.id,item.uid);setReplaceId(null);}}>Confirm replacement</button></div>}
        <div className="gear-footer"><small>{item.level>=10?"MAX LEVEL":cost.bones+" Bones + "+cost.stone+" Stone to upgrade"}</small></div>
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
