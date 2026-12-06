import {savedGearIds} from './gearProtection.js';
import React,{useMemo,useState} from 'react';
import {Swords,Shield,Droplets,Leaf,Check,Lock,ArrowUpRight,Info,Layers,Compass} from 'lucide-react';
import {EQUIPMENT_SETS,setDefinition,setsForBoss,setSources} from './equipmentSets.js';
import {equipmentSetBonuses,compareGear,gearDefinition,gearUpgradeCost,EQUIPMENT_SLOTS} from './equipment.js';
import {encounters,biomes,money,speciesForDino} from './game.js';
import {MUTANT_BOSSES} from './mutantBosses.js';
import './equipmentSets.css';
const icons={Swords,Shield,Droplets,Leaf};
const signed=n=>(n>0?'+':'')+money(n);
export function SetLoadout({dinoId,inventory}){
 const {sets}=equipmentSetBonuses(dinoId,inventory);
 return <section className="es-loadout" aria-label="Equipped set bonuses"><h3><Layers size={16}/>SET BONUSES</h3>
 {sets.length?sets.map(set=><div key={set.id} className={'es-equipped es-'+set.id}><div><strong>{set.name}</strong><b>{set.count}/3 pieces</b></div><p className={set.count>=2?'is-active':''}>{set.count>=2?<Check size={13}/>:<Lock size={13}/>}2 pieces · {set.two}</p><p className={set.count>=3?'is-active':''}>{set.count>=3?<Check size={13}/>:<Lock size={13}/>}3 pieces · {set.three}</p></div>):<p className="es-muted">No set pieces equipped. Discover sets in the Set Field Guide.</p>}
 <small>Bonuses require different slots on the same dinosaur. Tiers can be mixed. Three-piece effects apply in campaign battles; power checks use equipment stats only.</small></section>;
}
export function GearComparison({save,dinoId,item}){
 const comparison=compareGear(save,dinoId,item.uid);
 if(!comparison.ok)return null;
 const currently=save.inventory.equipped?.[dinoId]?.[gearDefinition(item.baseId)?.slot];
 if(currently===item.uid)return null;
 return <div className="es-comparison" aria-label="Compared with current loadout"><small>LOADOUT CHANGE · SET STATS INCLUDED</small><div><span className={comparison.delta.attack<0?'negative':'positive'}>{signed(comparison.delta.attack)} ATK</span><span className={comparison.delta.hp<0?'negative':'positive'}>{signed(comparison.delta.hp)} HP</span></div>
 {comparison.gained.map(b=><p className="positive" key={b.key}>Unlocks {b.name} {b.pieces}-piece · {b.text}</p>)}
 {comparison.lost.map(b=><p className="negative" key={b.key}>Loses {b.name} {b.pieces}-piece · {b.text}</p>)}
 </div>;
}
export function SetFieldGuide({save,dinoId,onFindBoss,onSelectDino,onDuplicateUpgrade,battleActive}){
 const [tier,setTier]=useState(Math.max(2,Math.min(10,Math.ceil(save.stage/1000))));
 const [review,setReview]=useState(null);
 const equipped=equipmentSetBonuses(dinoId,save.inventory).sets;
 const owned=save.dinos.filter(d=>d.owned);
 const sources=useMemo(()=>Object.fromEntries(EQUIPMENT_SETS.map(s=>[s.id,setSources(encounters,s.id,tier)])),[tier]);
 return <section className="es-guide" aria-label="Set Field Guide"><div className="es-guide-heading"><div><span>THE MUTANT GUARDIAN COLLECTION</span><h2>Choose a set. Plan your hunt.</h2><p>Four original sets, three slots each. Find better-tier pieces without losing the identity of your build.</p></div><div className="es-guide-controls"><label>Selected companion<select aria-label="Set guide companion" value={dinoId||owned[0]?.id||""} onChange={e=>onSelectDino?.(e.target.value)}>{owned.map(d=><option key={d.id} value={d.id}>{d.name||speciesForDino(d)?.name} · {speciesForDino(d)?.species}</option>)}</select></label><label>Reward tier<select aria-label="Set reward tier" value={tier} onChange={e=>setTier(Number(e.target.value))}>{Array.from({length:9},(_,i)=><option key={i} value={i+2}>Expedition {i+2}</option>)}</select></label></div></div>
 <div className="es-guide-note"><Info size={16}/><p>Each mutant victory drops <b>one</b> set item. A boss with two sets rolls them equally, then rolls one of three slots. Replays and stamina sweeps work; DNA stays first-clear only. These are loot tables, not a guarantee of a missing piece.</p></div>
 <div className="es-guide-grid">{EQUIPMENT_SETS.map(set=>{
  const Icon=icons[set.icon],count=equipped.find(s=>s.id===set.id)?.count||0;
  const ownedSlots=new Set((save.inventory?.items||[]).map(i=>gearDefinition(i.baseId)).filter(d=>d?.setId===set.id&&d.expeditionTier===tier).map(d=>d.slot));
  const locations=sources[set.id],cleared=locations.filter(e=>e.global<save.stage);
  const target=cleared.at(-1)||locations.find(e=>e.global<=save.stage)||locations[0];
  return <article key={set.id} className={'es-set-card es-'+set.id}><div className="es-set-header"><span className="es-emblem"><Icon size={27}/></span><div><small>{set.role.toUpperCase()}</small><h3>{set.name}</h3></div><b>{count}/3<small>ON SELECTED</small></b></div>
   <div className="es-bonus-row"><span className={count>=2?'earned':''}>2</span><p>{set.two}</p></div><div className="es-bonus-row"><span className={count>=3?'earned':''}>3</span><p>{set.three}</p></div>
   <div className="es-owned-slots" aria-label={'Owned Tier '+tier+' '+set.name+' pieces'}>{EQUIPMENT_SLOTS.map(slot=><span className={ownedSlots.has(slot.id)?'owned':''} key={slot.id}>{ownedSlots.has(slot.id)?<Check size={13}/>:<Lock size={13}/>}T{tier} {slot.label}</span>)}</div>
   <details><summary>Piece sources and upgrade paths</summary><p>Clear stage {(tier-1)*1000+1} to unlock this tier’s pieces. Win a listed Mutant Guardian fight to roll a piece.</p>
    {EQUIPMENT_SLOTS.map(slot=>{
     const baseId='set-'+set.id+'-'+tier+'-'+slot.id;
     const items=(save.inventory?.items??[]).filter(item=>item.baseId===baseId).sort((a,b)=>b.level-a.level);
     const item=items.find(item=>save.inventory.equipped?.[dinoId]?.[slot.id]===item.uid)??items[0];
     const donor=items.find(spare=>spare.uid!==item?.uid&&spare.level===1&&!spare.locked&&!savedGearIds(save).has(spare.uid)&&!Object.values(save.inventory.equipped??{}).some(slots=>Object.values(slots).includes(spare.uid)));
     const sample={uid:"set-preview-"+baseId,baseId,level:1};
     const sampleSave={...save,inventory:{...save.inventory,items:[...(save.inventory?.items??[]),sample]}};
     const cost=item&&gearUpgradeCost(item.level);
     const confirming=review?.target===item?.uid&&review?.donor===donor?.uid&&review?.level===item?.level;
     return <div key={slot.id}><strong>{gearDefinition(baseId).name}</strong>{item&&<><p>Owned · Lv {item.level}</p></> }<p>Level 1 fitting preview</p><GearComparison save={sampleSave} dinoId={dinoId} item={sample}/>
      {donor&&cost&&(confirming?<><p>Consume the unlocked, unequipped Lv 1 spare and pay {money(cost.bones)} Bones?</p><button type="button" disabled={battleActive} onClick={()=>{setReview(null);onDuplicateUpgrade(item.uid,donor.uid,item.level);}}>Confirm spare upgrade</button><button type="button" onClick={()=>setReview(null)}>Cancel</button></>:<button type="button" disabled={battleActive||save.stage<=gearDefinition(baseId).unlock} onClick={()=>setReview({target:item.uid,donor:donor.uid,level:item.level})}>Review upgrade with spare</button>)}
     </div>;
    })}
   </details>
   <div className="es-boss-names"><small>HUNT THESE MUTANTS</small>{set.bosses.map(id=><span key={id}>{MUTANT_BOSSES.find(b=>b.id===id)?.name.replace(/^THE /,'')} <em>{setsForBoss(id).length===1?'Dedicated set':'Shared loot table'}</em></span>)}</div>
   <button className="es-find" disabled={!target} onClick={()=>onFindBoss?.(target.global)}><Compass size={16}/>{target?target.global<save.stage?'Revisit source · '+target.global:target.global===save.stage?'Fight source · '+target.global:'Preview locked source · '+target.global:'No source this tier'}<ArrowUpRight size={15}/></button>
   <details><summary>All Tier {tier} sources ({locations.length})</summary><div className="es-source-list">{locations.map(e=><button key={e.global} onClick={()=>onFindBoss?.(e.global)}><span>Stage {e.global} · {biomes[e.biome].name}<small>{e.enemy.replace(/^THE /,'')}</small></span>{e.global<save.stage?<Check size={14}/>:e.global===save.stage?<Swords size={14}/>:<Lock size={14}/>}</button>)}</div></details>
  </article>;
 })}</div><p className="es-guide-foot">Existing equipment, upgrades and locks are retained. Higher-tier set pieces have stronger base stats; two- and three-piece effects do not stack across tiers. Set items use normal gear slots and can be locked. Three-piece combat effects apply in campaign fights; stat-only dungeons, Titan checks and sweeps do not simulate these effects.</p></section>;
}
