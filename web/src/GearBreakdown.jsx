import {savedGearIds} from './gearProtection.js';
import React,{useMemo,useState} from "react";
import {Trash2,ShieldCheck,ChevronDown,CheckCircle2,AlertTriangle} from "lucide-react";
import {EQUIPMENT,inventoryCapacity,gearDefinition} from "./equipmentCatalog.js";
import {campaignRackSummary} from "./campaignRackCopy.js";
import {equippedGearIds,quoteGearSalvage,salvageValue} from "./gearSalvage.js";
import "./gearBreakdown.css";
const format=value=>value.toLocaleString("en-AU");
export default function GearBreakdown({save,onSalvage}){
 const [open,setOpen]=useState(false),[rarity,setRarity]=useState("All");
 const [selected,setSelected]=useState([]),[review,setReview]=useState(null),[acknowledged,setAcknowledged]=useState(false);
 const inventory=save.inventory,items=inventory?.items||[];
 const equipped=useMemo(()=>equippedGearIds(inventory),[inventory]);
 const visible=items.filter(item=>rarity==="All"||gearDefinition(item.baseId)?.rarity===rarity);
 const selectedSet=new Set(selected),presetGear=savedGearIds(save);
 const quote=quoteGearSalvage(save,review||selected,EQUIPMENT);
 const free=Math.max(0,inventoryCapacity(save)-items.length);
 const common=items.filter(item=>!equipped.has(item.uid)&&!item.locked&&!presetGear.has(item.uid)&&item.level===1&&gearDefinition(item.baseId)?.rarity==="Common");
 function toggle(uid){setReview(null);setAcknowledged(false);setSelected(previous=>previous.includes(uid)?previous.filter(x=>x!==uid):[...previous,uid]);}
 function chooseSpare(includeRare=false){
  setSelected(items.filter(item=>!equipped.has(item.uid)&&!item.locked&&!presetGear.has(item.uid)&&item.level===1&&["Common",...(includeRare?["Rare"]:[])].includes(gearDefinition(item.baseId)?.rarity)).map(item=>item.uid));
  setReview(null);setAcknowledged(false);setOpen(true);
 }
 function beginReview(){if(!quote.ok)return;setReview([...quote.ids]);setAcknowledged(false);}
 function confirm(){
  // Recompute immediately as well as inside the parent's functional save update.
  const latest=quoteGearSalvage(save,review,EQUIPMENT);
  if(!latest.ok||(latest.legendary&&!acknowledged))return;
  onSalvage(latest.ids);setReview(null);setSelected([]);setAcknowledged(false);
 }
 return <section className={"gear-breakdown panel"+(free<2?" gear-breakdown-full":"")} aria-label="Break down unwanted equipment">
  <div className="gear-breakdown-header"><div><strong><Trash2 size={19}/> BREAK DOWN UNWANTED GEAR</strong><p>Remove spare equipment to regain Bones and Stone. {free} of {inventoryCapacity(save)} slots free. {campaignRackSummary(save)}.</p></div>
   <button type="button" aria-expanded={open} aria-controls="gear-breakdown-controls" onClick={()=>{setOpen(value=>!value);setReview(null);}}> {open?"CLOSE MANAGER":"MANAGE INVENTORY"} <ChevronDown size={15}/></button></div>
  {free<2&&<p className="gear-breakdown-warning" role="status"><AlertTriangle size={16}/> Free at least two slots before a first-clear mutant boss fight.</p>}
  <div className="gear-breakdown-capacity" role="progressbar" aria-label="Equipment storage used" aria-valuemin={0} aria-valuemax={inventoryCapacity(save)} aria-valuenow={items.length}><span style={{width:Math.min(100,items.length/inventoryCapacity(save)*100)+"%"}}/></div>
  {open&&<div id="gear-breakdown-controls">
   <p className="gear-breakdown-protection"><ShieldCheck size={16}/> Equipped, locked and saved-build items are protected. Quick selections exclude upgraded, Epic and Legendary gear. Nothing is removed until you confirm.</p>
   <div className="gear-breakdown-actions"><button type="button" disabled={!common.length} onClick={()=>chooseSpare(false)}>SELECT SPARE COMMON</button><button type="button" onClick={()=>chooseSpare(true)}>SELECT SPARE COMMON + RARE</button><button type="button" disabled={!selected.length} onClick={()=>{setSelected([]);setReview(null);}}>CLEAR SELECTION</button></div>
   <div className="gear-breakdown-filters" aria-label="Filter gear by rarity">{["All","Common","Rare","Epic","Legendary"].map(value=><button type="button" key={value} aria-pressed={rarity===value} onClick={()=>setRarity(value)}>{value}</button>)}</div>
   <div className="gear-breakdown-items">{visible.map(item=>{
    const definition=gearDefinition(item.baseId),reward=salvageValue(item,definition),protectedItem=equipped.has(item.uid)||item.locked===true||presetGear.has(item.uid);
    if(!definition||!reward)return null;
    return <label key={item.uid} className={"gear-breakdown-row"+(protectedItem?" protected":"")+(selectedSet.has(item.uid)?" selected":"")}>
     <input type="checkbox" checked={selectedSet.has(item.uid)} disabled={protectedItem||!!review} onChange={()=>toggle(item.uid)} aria-label={"Select "+definition.name+" level "+item.level+" for breakdown"}/>
     <span><b>{definition.name}</b><small>{definition.rarity} · Level {item.level}{item.locked?" · LOCKED — PROTECTED":presetGear.has(item.uid)?" · SAVED BUILD — PROTECTED":protectedItem?" · EQUIPPED — PROTECTED":""}</small><small>+{format(reward.bones)} Bones · +{reward.stones} Stone</small></span>
     {protectedItem&&<ShieldCheck size={17}/>}</label>;
   })}{!visible.length&&<p>No gear in this category.</p>}</div>
   {!review&&<div className="gear-breakdown-summary" aria-live="polite"><span>{quote.ok?<><b>{quote.count} selected · {quote.count} slots freed</b><small>Receive {format(quote.reward.bones)} Bones and {format(quote.reward.stones)} Stone</small></>:selected.length?<b>{quote.reason}</b>:<b>Select unequipped gear above.</b>}</span><button type="button" disabled={!quote.ok} onClick={beginReview}>REVIEW BREAKDOWN</button></div>}
   {review&&<section className="gear-breakdown-review" aria-label="Confirm equipment breakdown" aria-live="polite">
    <h3><AlertTriangle size={18}/> CONFIRM BREAKDOWN</h3>
    {quote.ok?<><p>Permanently remove these <b>{quote.count} items</b> and free <b>{quote.count} inventory slots</b>. This cannot be undone.</p>
     <ul>{quote.items.map(item=><li key={item.uid}>{item.name} · Level {item.level} · {item.rarity}</li>)}</ul>
     <strong className="gear-breakdown-returns">+{format(quote.reward.bones)} Bones · +{format(quote.reward.stones)} Stone</strong>
     {quote.legendary>0&&<label className="gear-breakdown-legendary"><input type="checkbox" checked={acknowledged} onChange={event=>setAcknowledged(event.target.checked)}/> I understand this removes {quote.legendary} Legendary item{quote.legendary===1?"":"s"}.</label>}
    </>:<p role="alert">{quote.reason}</p>}
    <div className="gear-breakdown-actions"><button type="button" onClick={()=>{setReview(null);setAcknowledged(false);}}>CANCEL</button><button type="button" className="gear-breakdown-confirm" disabled={!quote.ok||(quote.legendary>0&&!acknowledged)} onClick={confirm}><CheckCircle2 size={15}/> CONFIRM BREAKDOWN</button></div>
   </section>}
  </div>}
 </section>;
}
