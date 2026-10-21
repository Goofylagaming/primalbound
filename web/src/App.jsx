import React,{useEffect,useMemo,useRef,useState} from "react";
import {Swords,Map,Users,Pickaxe,Flame,Trophy,Menu,X,Shield,Zap,Heart,Coins,ChevronRight,ChevronLeft,Lock,CheckCircle2,Search,Download,Upload,Play,Pause,RotateCcw,Crown,Star,ArrowUpCircle,Leaf,Dna,Castle} from "lucide-react";
import {species,art,biomes,encounters,EXPEDITION_TIERS,STAGES_PER_TIER,STAGES_PER_BIOME,campaignPosition,expeditionAscension,money,recruitCost,newSave,restore,idleYield,speciesForDino} from "./game.js";
import {settleStamina,staminaNextIn,repeatStage,canAutoAdvance,autoJourneyNext,DAILY_MISSIONS,dailyForNow,creditDaily,claimDaily} from "./progression.js";
import {expeditionCacheForTier,claimExpeditionCache} from "./expeditionRewards.js";
import {takeCampRest,brewStamina,brewReadyIn,REST_AMOUNT,BREW_AMOUNT,BREW_HERBS,BREW_BONES} from "./staminaRecovery.js";
import {forgeHybrid,recoverPastDNA,grantMutantDNA,dnaAmount} from "./genetics.js";
import GeneticLab from "./GeneticLab.jsx";
import {acquireMutation,enterDungeon,mutationBonus,combatPower} from "./endgame.js";
import {MutationsPage,DungeonsPage} from "./EndgamePages.jsx";
import EquipmentPage from "./EquipmentPage.jsx";
import {equipGear,unequipGear,upgradeGear,salvageGear,awardGear,rollEncounterLoot,rollDungeonLoot,firstClearGuardianGear,hasMutantLootCapacity,equipmentStats,gearDefinition,autoEquipBest} from "./equipment.js";
import {growthBonuses,growthPercent,isPrimeActive,trainGrowth,trainGrowthBulk,awakenPrime,growthCost,MAX_GROWTH,PRIME_GROWTH,nextGrowthReward,effectiveGrowthStats} from "./growth.js";
import GrowthPage from "./GrowthPage.jsx";
import {assignTalent,talentBonuses,talentRegen,recordMastery,claimMastery,challengeTitan,titanPowerBonus} from "./legacySystems.js";
import {TalentPage,HuntsPage} from "./LegacyPages.jsx";
import HatcheryPage from "./HatcheryPage.jsx";
import {breedEgg,hatchEgg,geneBonuses,speciesIdOf,renameOffspring} from "./breeding.js";
import {useCloudAccount} from "./cloudAccounts.js";
import AccountPanel,{AccountButton} from "./AccountPanel.jsx";
import BattlePresentation from "./BattlePresentation.jsx";
import {createBattle,advanceBattle} from "./combatV2.js";
import "./expeditionTiers.css";
import {inspectSaveImport,commitGuestImport} from "./saveTransfer.js";

const SAVE_KEY="primalbound-independent-v2";
const fallback={rex:"🦖",tri:"🦕",stego:"🦕",deino:"🐊",ptera:"🪽",anky:"🦕",giga:"🦖"};
const groupFallback={"Oceans":"🐋","Fliers":"🦅","Mammals":"🐾","Ancient Wildlife":"🦂","Deepwilds":"👾","Mythic Beasts":"🐉","Dinosaurs":"🦖"};
const portraitGlyph=id=>fallback[id]||groupFallback[species.find(x=>x.id===id)?.group]||"🦖";
function loadSave(){try{return restore(JSON.parse(localStorage.getItem(SAVE_KEY)||"null"));}catch{return newSave();}}
function Portrait({id,name,prime=false,className=""}){const [failed,setFailed]=useState(false);return <div className={"portrait "+className}>{art.creature[id]&&!failed?<img loading="lazy" src={art.creature[id]} alt={name} onError={()=>setFailed(true)}/>:<span className="silhouette">{portraitGlyph(id)}</span>}{prime&&<span className="prime-ribbon">✦ PRIME</span>}</div>}
const menu=[["world",Map,"EXPEDITION"],["roster",Users,"SANCTUARY"],["growth",ArrowUpCircle,"GROWTH"],["hatchery",Heart,"HATCHERY"],["talents",Star,"TALENTS"],["camp",Pickaxe,"IDLE CAMP"],["equipment",Shield,"ARMOURY"],["mutations",Dna,"GENE TRAITS"],["genetics",Dna,"DNA LAB"],["dungeons",Castle,"DUNGEONS"],["hunts",Crown,"TITAN HUNTS"],["forge",Flame,"PRIME FORGE"],["legacy",Trophy,"LEGACY"]];
export default function App(){
 const [save,setSave]=useState(loadSave);
 const cloud=useCloudAccount(save,setSave,SAVE_KEY);
 const [tab,setTab]=useState("world");
 const [menuOpen,setMenuOpen]=useState(false);
 const [biome,setBiome]=useState(Math.min(biomes.length-1,campaignPosition(save.stage).biome));
 const [group,setGroup]=useState(campaignPosition(save.stage).group);
 const [stage,setStage]=useState(Math.max(1,Math.min(encounters.length,save.stage)));
 const [expeditionTierIndex,setExpeditionTierIndex]=useState(campaignPosition(save.stage).tierIndex);
 const [search,setSearch]=useState("");
 const [filter,setFilter]=useState("All");
 const [combat,setCombat]=useState(null);
 const [paused,setPaused]=useState(false);
 const [speed,setSpeed]=useState(1);
 const [tick,setTick]=useState(Date.now());
 const [message,setMessage]=useState("");
 const [importNotice,setImportNotice]=useState(null);
 const [migrationHidden,setMigrationHidden]=useState(()=>{try{return localStorage.getItem("primalbound-migration-hint-dismissed")==="yes";}catch{return false;}});
 const fileRef=useRef(null);
 // Guest and signed-in account backups are managed separately by useCloudAccount.
 useEffect(()=>{const timer=setInterval(()=>setTick(Date.now()),5000);return()=>clearInterval(timer);},[]);
 const showMessage=(s)=>{setMessage(s);window.setTimeout(()=>setMessage(""),3300)};
 const party=save.dinos.filter(d=>d.owned&&save.active.includes(d.id));
 const packPower=combatPower(party,save.idle,save.inventory,save.titans)*expeditionAscension(save.stage);
 const owned=save.dinos.filter(d=>d.owned).length;
 const current=encounters[Math.max(0,Math.min(encounters.length-1,stage-1))];
 const visible=useMemo(()=>save.dinos.filter(d=>{const s=speciesForDino(d);return s&&(filter==="All"||filter==="Owned"&&d.owned||filter==="EXPANDED ROSTER"&&s.id.startsWith("ark-")||s.diet===filter||s.group===filter)&&(s.name.toLowerCase().includes(search.toLowerCase())||s.species.toLowerCase().includes(search.toLowerCase()));}),[save.dinos,filter,search]);
 const yields=idleYield(save.idle,tick);
 const stamina=settleStamina(save.stamina,tick);
 const staminaNext=staminaNextIn(save.stamina,tick);
 const daily=dailyForNow(save.daily,tick);
 function changeTab(key){setTab(key);setMenuOpen(false);}
 function changeBiome(i){
  if(!Number.isInteger(i)||i<0||i>=biomes.length)return;
  const start=expeditionTierIndex*STAGES_PER_TIER+i*STAGES_PER_BIOME+1;
  const selected=Math.max(start,Math.min(start+49,save.stage));
  setBiome(i);setGroup(Math.floor((selected-start)/10));setStage(selected);
 }
 function changeTier(i){
  if(!Number.isInteger(i)||i<0||i>=EXPEDITION_TIERS.length)return;
  const tier=EXPEDITION_TIERS[i],selected=Math.max(tier.min,Math.min(tier.max,save.stage));
  const position=campaignPosition(selected);
  setExpeditionTierIndex(i);setBiome(position.biome);setGroup(position.group);setStage(selected);
 }
 function chooseStage(n){
  const position=campaignPosition(n);
  setStage(position.global);setGroup(position.group);setBiome(position.biome);setExpeditionTierIndex(position.tierIndex);
 }
 function breedParents(first,second){
  const result=breedEgg(save,first,second,species,Date.now());
  if(!result.ok){showMessage(result.reason);return;}
  setSave(prev=>{const latest=breedEgg(prev,first,second,species,Date.now(),()=>0.25);if(!latest.ok)return prev;
    // Retain the exact inherited egg from the initial operation.
    return {...latest.save,hatchery:{...latest.save.hatchery,eggs:[...prev.hatchery.eggs,result.egg]}};
  });
  showMessage("Egg created! Visit the Hatchery when incubation finishes.");
 }
 function hatchBaby(eggId){
  const result=hatchEgg(save,eggId,species,Date.now());
  if(!result.ok){showMessage(result.reason);return;}
  setSave(prev=>{const latest=hatchEgg(prev,eggId,species,Date.now());return latest.ok?latest.save:prev;});
  showMessage(result.child.name+" hatched! New dinosaur added to Sanctuary.");
 }
 function renameBaby(id,name){
  const result=renameOffspring(save,id,name);
  if(!result.ok){showMessage(result.reason);return false;}
  setSave(prev=>{const changed=renameOffspring(prev,id,name);return changed.ok?changed.save:prev;});
  showMessage("Hatchling renamed successfully.");
  return true;
 }
 function deployHatchling(id){
  if(!save.dinos.some(d=>d.id===id&&d.owned)){showMessage("Hatchling not found.");return;}
  if(save.active.length>=3){showMessage("Remove a party member first.");return;}
  if(save.active.includes(id))return;
  setSave(prev=>({...prev,active:[...prev.active,id]}));
  showMessage("Hatchling deployed to battle party!");
 }
 function train(id){
  const outcome=trainGrowth(save,id);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const result=trainGrowth(previous,id);return result.ok?result.save:previous;});
  const newGrowth=growthPercent(save.dinos.find(x=>x.id===id))+1;
  showMessage(newGrowth+"% growth!"+(outcome.unlocked.length?" Unlocked: "+outcome.unlocked.map(x=>x.name).join(", "):""));
 }
 function grow(dinoIds,steps=1,silent=false){
  // Functional update is essential while holding: every repeat uses fresh Bones.
  const before=trainGrowthBulk(save,dinoIds,steps);
  if(!before.ok){if(!silent)showMessage(before.reason);return;}
  setSave(prev=>{const result=trainGrowthBulk(prev,dinoIds,steps);return result.ok?result.save:prev;});
  if(!silent)showMessage("Growth upgraded: "+before.levels+" level"+(before.levels===1?"":"s")+" · "+money(before.cost)+" Bones.");
 }
 function recruit(id){const s=species.find(x=>x.id===id);if(!s)return;if(s.group==="Hybrids"){showMessage("Evolve this dinosaur in the DNA Laboratory.");changeTab("genetics");return;}const cost=recruitCost(s);if(save.stage<s.unlock){showMessage("Requires campaign level "+s.unlock);return;}if(save.bones<cost){showMessage("Need "+money(cost)+" Bones");return;}setSave(v=>({...v,bones:v.bones-cost,dinos:v.dinos.map(d=>d.id===id?{...d,owned:true}:d)}));showMessage(s.species+" recruited!");}
 function toggle(id){const on=save.active.includes(id);if(on&&save.active.length===1){showMessage("One dinosaur must remain active");return;}if(!on&&save.active.length===3){showMessage("Party is full (3 max)");return;}setSave(s=>({...s,active:on?s.active.filter(x=>x!==id):[...s.active,id]}));}
 function awaken(id){
  const outcome=awakenPrime(save,id);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const result=awakenPrime(previous,id);return result.ok?result.save:previous;});
  showMessage("PRIME AWAKENED! Permanent evolution unlocked.");
 }
 function sweepStage(runs){
  const result=repeatStage(save,current,runs,Date.now());
  const drops=result.ok?rollEncounterLoot(current,runs):[];
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{
    const applied=repeatStage(previous,current,runs,Date.now());
    return applied.ok?{...recordMastery(awardGear(applied.save,drops),biomes[current.biome].id,runs),daily:creditDaily(previous.daily,{wins:runs,sweeps:runs})}:previous;
  });
  showMessage(runs+"× CLEARED! +"+money(result.reward.bones)+" Bones"+(drops.length?" · "+drops.length+" gear drop"+(drops.length===1?"":"s"):""));
 }
 function equipToDino(dinoId,uid){
  const outcome=equipGear(save,dinoId,uid);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const latest=equipGear(previous,dinoId,uid);return latest.ok?latest.save:previous;});
  showMessage("Equipment successfully fitted!");
 }
 function autoEquip(dinoIds){
  const result=autoEquipBest(save,dinoIds);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(prev=>{const latest=autoEquipBest(prev,dinoIds);return latest.ok?latest.save:prev;});
  showMessage("AUTO EQUIP: "+result.equipped+" equipment slot"+(result.equipped===1?"":"s")+" improved!");
 }
 function removeFromDino(dinoId,slot){
  const outcome=unequipGear(save,dinoId,slot);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const latest=unequipGear(previous,dinoId,slot);return latest.ok?latest.save:previous;});
  showMessage("Item returned to inventory.");
 }
 function upgradeItem(uid){
  const outcome=upgradeGear(save,uid);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const latest=upgradeGear(previous,uid);return latest.ok?latest.save:previous;});
  showMessage("Item upgraded! +18% to base equipment stats per additional level.");
 }
 function salvageItem(uid){
  const outcome=salvageGear(save,uid);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const latest=salvageGear(previous,uid);return latest.ok?latest.save:previous;});
  showMessage("Salvaged: +"+outcome.reward.stones+" Stone, +"+outcome.reward.bones+" Bones.");
 }
 function investTalent(dinoId,branchId){
  const outcome=assignTalent(save,dinoId,branchId);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const updated=assignTalent(previous,dinoId,branchId);return updated.ok?updated.save:previous;});
  showMessage(outcome.branch.name+" has gained a rank!");
 }
 function claimBiomeMastery(biomeId,threshold){
  const outcome=claimMastery(save,biomeId,threshold);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const updated=claimMastery(previous,biomeId,threshold);return updated.ok?updated.save:previous;});
  showMessage("Biome mastery achieved! +"+money(outcome.reward.bones)+" Bones, +"+outcome.reward.shards+" Shards");
 }
 function fightTitan(index){
  const result=challengeTitan(save,index,packPower,biomes,encounters,Date.now());
  if(!result.ok){showMessage(result.reason);return result;}
  setSave(previous=>{const updated=challengeTitan(previous,index,packPower,biomes,encounters,Date.now());return updated.ok?(updated.victory?recordMastery(updated.save,biomes[index].id,3):updated.save):previous;});
  showMessage(result.victory?"Titan conquered! A permanent trophy aura unlocked.":"Your pack survived "+result.cleared+" of 3 Titan phases.");
  return result;
 }
 function claimMission(id){
  const outcome=claimDaily(save,id,Date.now());
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(s=>{const latest=claimDaily(s,id,Date.now());return latest.ok?latest.save:s;});
  showMessage("Daily mission completed! +"+money(outcome.reward.bones)+" Bones");
 }
 function claimPastDNA(){
  const outcome=recoverPastDNA(save,encounters);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(prev=>{const latest=recoverPastDNA(prev,encounters);return latest.ok?latest.save:prev;});
  showMessage("Recovered "+outcome.amount+" DNA from "+outcome.stages+" mutant guardians.");
 }
 function evolveHybrid(id){
  const outcome=forgeHybrid(save,id);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(prev=>{const latest=forgeHybrid(prev,id);return latest.ok?latest.save:prev;});
  showMessage(outcome.hybrid.species+" evolved!");
 }
 function recoverEnergy(kind){
  const operation=kind==="rest"?takeCampRest:brewStamina;
  const result=operation(save,Date.now());
  if(!result.ok){showMessage(result.reason);return;}
  setSave(prev=>{const next=operation(prev,Date.now());return next.ok?next.save:prev;});
  showMessage("+"+result.gained+" stamina recovered!");
 }
 function claimTierReward(tierId){
  const outcome=claimExpeditionCache(save,tierId);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(current=>{const claimed=claimExpeditionCache(current,tierId);return claimed.ok?claimed.save:current;});
  showMessage("Expedition Tier "+tierId+" cache claimed: +"+money(outcome.reward.bones)+" Bones, +"+money(outcome.reward.essence)+" Prime, +"+money(outcome.reward.shards)+" Shards!");
 }
 function applyTrait(dinoId,traitId){
   const outcome=acquireMutation(save,dinoId,traitId,species);
   if(!outcome.ok){showMessage(outcome.reason);return;}
   if(!window.confirm("Permanently give "+(save.dinos.find(x=>x.id===dinoId)?.name||speciesForDino(save.dinos.find(x=>x.id===dinoId))?.name)+" "+outcome.mutation.name+"? This uses "+outcome.mutation.shards+" Mutation Shards and "+money(outcome.mutation.bones)+" Bones."))return;
   setSave(current=>{const latest=acquireMutation(current,dinoId,traitId,species);return latest.ok?latest.save:current;});
   showMessage(outcome.mutation.name+" successfully evolved!");
 }
 function enterChallenge(dungeonId){
   const outcome=enterDungeon(save,dungeonId,packPower,Date.now());
    const loot=outcome.ok?rollDungeonLoot(outcome.challenge,outcome.victory):[];
   if(!outcome.ok){showMessage(outcome.reason);return outcome;}
   setSave(current=>{const latest=enterDungeon(current,dungeonId,packPower,Date.now());return latest.ok?awardGear(latest.save,loot):current;});
   showMessage(outcome.victory?"Ancient guardian defeated!"+(loot.length?" Gear found!":""):"Your pack reached floor "+outcome.floorsCleared+"/5.");
    outcome.loot=loot;
   return outcome;
 }
 function startBattle(index,autoFromVictory=false){
  if(!Number.isInteger(index)||index<1||index>encounters.length||(index>save.stage&&!autoFromVictory)){showMessage("Clear the previous stage first");return;}
  if(!hasMutantLootCapacity(save,encounters[index-1])){showMessage("Keep two free gear slots before first-clearing a mutated guardian to receive its exclusive equipment.");return;}
  try{setCombat(createBattle(encounters[index-1],party,save));setPaused(false);}
  catch(error){showMessage(error.message||"Unable to start battle");}
 }
 useEffect(()=>{
  if(!combat||combat.ended||paused)return;
  const timer=setTimeout(()=>{
   const e=encounters[combat.index-1];
   const progressed=advanceBattle(combat,e);
   const won=progressed.ended&&progressed.victory,lost=progressed.ended&&!progressed.victory;
   if(won){
    const next=encounters[combat.index];
    const nextAuto=autoJourneyNext(combat.index,save.stage,next,packPower,save.autoAdvance,save.autoMode);
    const firstClear=e.global>=save.stage;
    const drops=[...rollEncounterLoot(e,1),...(firstClear?firstClearGuardianGear(e):[])];
    const reward=firstClear?e.firstClear:{bones:0,essence:0,shards:0};
    const lines=[...progressed.feed];
    if(firstClear&&e.mutation)lines.push("DNA RESEARCH: +"+dnaAmount(e)+" fragments (first clear only)");
    if(firstClear&&e.boss)lines.push("FIRST CLEAR BONUS: +"+money(reward.bones)+" Bones, +"+reward.essence+" Prime, +"+reward.shards+" Shards");
    if(drops.length)lines.push("Found "+drops.map(x=>gearDefinition(x.baseId)?.name).join(", ")+"!");
    if(nextAuto)lines.push("Auto-advance: next stage ready!");
    setSave(prev=>{
     const first=e.global>=prev.stage,bonus=first?e.firstClear:{bones:0,essence:0,shards:0};
     const rewardSave=awardGear({...prev,wins:prev.wins+1,stage:Math.max(prev.stage,e.global+1),
      bones:prev.bones+e.reward+bonus.bones,essence:prev.essence+e.essence+bonus.essence,
      shards:(prev.shards||0)+e.shards+bonus.shards,daily:creditDaily(prev.daily,{wins:1})},drops);
     const dna=first?grantMutantDNA(rewardSave,e):{ok:false};
     return recordMastery(dna.ok?dna.save:rewardSave,biomes[e.biome].id,1);
    });
    setCombat({...progressed,feed:lines.slice(-8),autoNext:nextAuto,lootDrops:drops,firstClearReward:reward});
   }else{setCombat(progressed);}
  },speed===4?240:speed===2?450:940);
  return()=>clearTimeout(timer);
 },[combat,paused,speed,packPower,save.autoAdvance,save.autoMode,save.stage,save.inventory,save.titans]);
 useEffect(()=>{
  if(!combat?.ended||!combat.victory||!combat.autoNext)return;
  const timer=setTimeout(()=>{
   const next=combat.autoNext;
   chooseStage(next);startBattle(next,true);
  },1750);
  return()=>clearTimeout(timer);
 },[combat]);
 function claimIdle(){if(!yields.minutes){showMessage("Your expedition hasn't finished a reward cycle yet");return;}setSave(s=>{const v=idleYield(s.idle);return {...s,bones:s.bones+v.bones,idle:{...s.idle,last:Date.now(),herbs:s.idle.herbs+v.herbs,stones:s.idle.stones+v.stones}};});showMessage("Collected offline supplies!");}
 function chooseJob(job){setSave(s=>{const v=idleYield(s.idle);return {...s,bones:s.bones+v.bones,idle:{...s.idle,last:Date.now(),herbs:s.idle.herbs+v.herbs,stones:s.idle.stones+v.stones,job}}});showMessage("Expedition changed! Accrued rewards collected.");}
 function craft(type){if(type==="claws"){if(save.bones<220||save.idle.stones<5){showMessage("Need 220 Bones and 5 Stone");return;}setSave(s=>({...s,bones:s.bones-220,idle:{...s.idle,stones:s.idle.stones-5,claws:s.idle.claws+1}}));}
 else {if(save.bones<180||save.idle.herbs<8){showMessage("Need 180 Bones and 8 Herbs");return;}setSave(s=>({...s,bones:s.bones-180,idle:{...s.idle,herbs:s.idle.herbs-8,guard:s.idle.guard+1}}));}
 showMessage("Equipment upgraded!");}
 function exportSave(){const blob=new Blob([JSON.stringify({...save,exportedAt:new Date().toISOString()},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="primalbound-save.json";a.click();URL.revokeObjectURL(url);}
  async function importSave(event){
    const file=event.target.files?.[0];
    if(!file)return;
    try{
      if(file.size>1000000)throw new Error("Save exceeds the 1 MB import limit.");
      const source=JSON.parse(await file.text());
      const {restored,summary,warning}=inspectSaveImport(source);
      const action=cloud.connected?"Your account is connected to cloud saving, so importing will replace its current progress. ":"";
      const message=action+"Import "+file.name+"?\n\nStage: "+summary.stage+" (currently "+save.stage+")\nDinosaurs: "+summary.dinosaurs+"\nBones: "+money(summary.bones)+"\n\nA local backup of your current save will be kept.";
      if(!window.confirm(message)){
        setImportNotice({ok:false,text:"Import cancelled. Your current save was not replaced."});return;
      }
      commitGuestImport(localStorage,SAVE_KEY,restored);
      setSave(restored);
      setCombat(null);
      chooseStage(Math.max(1,Math.min(encounters.length,restored.stage)));
      setTab("world");
      setImportNotice({ok:true,text:"Save restored to stage "+summary.stage+" · "+summary.dinosaurs+" dinosaurs · "+money(summary.bones)+" Bones."+(warning?" "+warning:"")+" A local backup of your previous save is retained."});
      showMessage("Imported stage "+summary.stage+" successfully!");
    }catch(e){
      setImportNotice({ok:false,text:"Import failed: "+(e.message||"Unrecognized save")+". Your previous progress was kept."});
      setTab("legacy");
    }finally{
      event.target.value="";
    }
  }
 const tierCache=expeditionCacheForTier(EXPEDITION_TIERS[expeditionTierIndex].id);
 const tierCacheReady=save.stage>tierCache.max;
 const tierCacheClaimed=(save.claimed||[]).includes(tierCache.key);
 const items=[{label:"FIRST VICTORY",target:1,value:save.wins},{label:"TRAILBLAZER",target:50,value:save.stage-1},{label:"BIOME CONQUEROR",target:encounters.length,value:save.stage-1},{label:"SANCTUARY KEEPER",target:15,value:owned},{label:"PRIME AWAKENING",target:1,value:save.dinos.filter(isPrimeActive).length},{label:"GENETICIST",target:3,value:save.dinos.reduce((sum,d)=>sum+(d.mutations||[]).length,0)},{label:"DUNGEON DELVER",target:5,value:Object.values(save.dungeons?.clears||{}).reduce((a,b)=>a+b,0)}];
 return <div className="shell">
  <aside className={"sidebar "+(menuOpen?"sidebar-open":"")}>
   <div className="brand"><span>P</span><div><strong>PRIMALBOUND</strong><small>RISE OF THE ANCIENTS</small></div></div>
   <div className="side-label">THE WILDLANDS</div><nav>{menu.map(([id,Icon,label])=><button key={id} className={tab===id?"active":""} onClick={()=>changeTab(id)}><Icon size={18}/>{label}{tab===id&&<span className="nav-arrow">◆</span>}</button>)}</nav>
   <div className="sidebar-foot"><div className="mini-label"><Star size={15}/> EXPLORER LV {Math.max(1,Math.floor(save.wins/5)+1)}</div><p>{biomes.length} biomes · {encounters.length} encounters · {species.length} dinosaurs</p><small>VIP REWARDS · COMING LATER</small></div>
  </aside>
  <div className="main">
   <header className="top"><button className="mobile-menu" onClick={()=>setMenuOpen(v=>!v)} aria-label="Menu"><Menu size={22}/></button><div className="breadcrumbs"><Leaf size={16}/> PRIMALBOUND <ChevronRight size={15}/><b>{menu.find(x=>x[0]===tab)?.[2]}</b></div><div className="top-right"><AccountButton cloud={cloud}/><div className="wallet"><span><Coins size={17}/> {money(save.bones)} <small>BONES</small></span><span><Zap size={17}/> {money(save.essence)} <small>PRIME</small></span><span title={stamina.value===100?"Stamina full":"Next stamina in "+Math.ceil(staminaNext/60000)+" min"}><Flame size={17}/> {stamina.value}/100 <small>STAMINA</small></span></div></div></header>
   {typeof window!=="undefined"&&window.location.pathname.startsWith("/primalbound")&&save.stage<=1&&!migrationHidden&&<div className="migration-banner">
    <div><strong>Played Primalbound on the old Render website?</strong><p>Progress is stored per website address. Export your save from the old site, then import it here under Legacy. Your progress has not automatically transferred.</p>
    <div className="migration-actions"><a href="https://primalbound-web-preview.onrender.com/" target="_blank" rel="noopener noreferrer">OPEN OLD GAME ↗</a><button onClick={()=>changeTab("legacy")}>GO TO SAVE IMPORT</button></div></div>
    <button aria-label="Dismiss save migration reminder" className="migration-dismiss" onClick={()=>{setMigrationHidden(true);localStorage.setItem("primalbound-migration-hint-dismissed","yes");}}>✕</button>
   </div>}
   {tab==="world"&&<>
    <section className="hero" style={{backgroundImage:biome<art.biome.length?`linear-gradient(90deg,rgba(6,22,14,.97),rgba(9,26,16,.76) 48%,rgba(9,26,16,.07)),url("${art.biome[biome]}")`:`radial-gradient(circle at 80% 30%,hsl(${(biome*44)%360} 35% 30%),transparent 56%),linear-gradient(130deg,#101b17,hsl(${(biome*44)%360} 35% 14%),#08130d)`}}><div><span className="eyebrow">EXPEDITION TIER {expeditionTierIndex+1} · BIOME {biome+1}</span><h1>{biomes[biome].name.toUpperCase()}</h1><p>{biomes[biome].subtitle}. Lead a pack of ancient creatures through 50 encounters and mighty guardians. Each expedition tier contains 1,000 levels across all 20 biomes.</p><div className="hero-tags"><span>🌍 {biomes.length} BIOMES</span><span>⚔ {encounters.length} LEVELS</span><span>🦖 {species.length} SPECIES</span></div></div></section>
    <section className="panel stamina-recovery" aria-label="Recover stamina"><div className="stamina-recovery-copy"><strong><Flame size={18}/> STAMINA RECOVERY · {stamina.value}/100</strong><small>1 free stamina every 5 minutes · {stamina.value===100?"Full":Math.ceil(staminaNext/60000)+" min to next point"}</small></div>
      <button disabled={stamina.value>=100||save.recovery?.day===new Date(tick).toISOString().slice(0,10)} onClick={()=>recoverEnergy("rest")}>🌿 DAILY REST +{REST_AMOUNT}</button>
      <button disabled={stamina.value>=100||brewReadyIn(save,tick)>0||save.idle.herbs<BREW_HERBS||save.bones<BREW_BONES} onClick={()=>recoverEnergy("brew")}>🧪 HERB TONIC +{BREW_AMOUNT}<small>{brewReadyIn(save,tick)>0?"Ready in "+Math.ceil(brewReadyIn(save,tick)/60000)+" min":BREW_HERBS+" Herbs + "+BREW_BONES+" Bones"}</small></button>
     </section>
    <div className="world-settings"><div><Star size={17}/><span><b>AUTO-ADVANCE</b><small>Continue after a victory when your pack power exceeds the next stage's threat.</small></span></div><button type="button" role="switch" aria-checked={save.autoAdvance} className={save.autoAdvance?"enabled":""} onClick={()=>setSave(s=>({...s,autoAdvance:!s.autoAdvance}))}>{save.autoAdvance?"ON":"OFF"}</button></div>
    <section className="panel auto-modes"><div><strong>AUTO JOURNEY</strong><small>Continuous mode keeps fighting until your pack is defeated, even if the next stage is stronger. Cautious mode advances only when pack power exceeds the next enemy. Both stop at stage 10,000.</small></div>
      <div><button className={save.autoMode!=="continuous"?"selected":""} onClick={()=>setSave(s=>({...s,autoMode:"cautious"}))}>CAUTIOUS</button><button className={save.autoMode==="continuous"?"selected":""} onClick={()=>setSave(s=>({...s,autoMode:"continuous"}))}>CONTINUOUS</button></div></section>
    <div className="section-title"><div><span>THE GREAT EXPEDITIONS · {EXPEDITION_TIERS.length} × 1,000 LEVELS</span><h2>Choose your expedition tier</h2></div><small>{money(Math.min(encounters.length,save.stage-1))}/{money(encounters.length)} cleared</small></div>
    <div className="expedition-tiers">{EXPEDITION_TIERS.map((tier,i)=>{
      const cleared=Math.max(0,Math.min(STAGES_PER_TIER,save.stage-tier.min));
      return <button key={tier.id} className={(expeditionTierIndex===i?"selected ":"")+(save.stage<tier.min?"locked":"unlocked")} onClick={()=>changeTier(i)}>
       <span className="tier-index">{String(tier.id).padStart(2,"0")}</span><span><strong>{tier.name.toUpperCase()}</strong><small>{tier.title} · LEVELS {money(tier.min)}–{money(tier.max)}</small><small>{cleared}/1,000 cleared · {tier.id===1?"WILDLANDS REWARDS":"UPGRADED REWARDS ×"+tier.rewardMultiplier}</small></span>
       {save.stage<tier.min?<Lock size={14}/>:cleared===STAGES_PER_TIER?<CheckCircle2 size={15}/>:<ChevronRight size={15}/>}
      </button>;
    })}</div>
    <section className="panel tier-cache" aria-label="Expedition tier completion cache">
      <div className="tier-cache-copy"><small><Crown size={16}/> EXPEDITION TIER {tierCache.tierId} COMPLETION CACHE</small>
       <h3>{EXPEDITION_TIERS[expeditionTierIndex].title} · Final Guardian Reward</h3>
       <p>Clear global stage {money(tierCache.max)} to unlock a one-time reward. Previously completed tiers can still claim theirs.</p></div>
      <div className="tier-cache-prizes"><span><Coins size={15}/> {money(tierCache.bones)} BONES</span><span><Zap size={15}/> {money(tierCache.essence)} PRIME</span><span><Dna size={15}/> {money(tierCache.shards)} SHARDS</span></div>
      <button className="tier-cache-claim" disabled={!tierCacheReady||tierCacheClaimed} onClick={()=>claimTierReward(tierCache.tierId)}>{tierCacheClaimed?"✓ CLAIMED":tierCacheReady?"CLAIM TIER CACHE":"LOCKED · CLEAR STAGE "+money(tierCache.max)}</button>
    </section>
    <div className="section-title"><div><span>{EXPEDITION_TIERS[expeditionTierIndex].name.toUpperCase()} · 20 BIOMES × 50 LEVELS</span><h2>Choose your biome</h2></div><small>{Math.max(0,Math.min(STAGES_PER_TIER,save.stage-1-expeditionTierIndex*STAGES_PER_TIER))}/1,000 cleared</small></div>
    <div className="biomes expedition-biomes">{biomes.map((b,i)=>{
      const first=expeditionTierIndex*STAGES_PER_TIER+i*STAGES_PER_BIOME+1;
      return <button key={b.id} className={biome===i?"selected":""} onClick={()=>changeBiome(i)}>
       <strong>{b.icon}</strong><span><small>BIOME {i+1} / {biomes.length}</small><b>{b.name}</b><small>{Math.max(0,Math.min(50,save.stage-first))}/50 CLEARED</small></span>{save.stage<first?<Lock size={15}/>:<ChevronRight size={15}/>}
      </button>;
    })}</div>
    <div className="section-title"><div><span>{biomes[biome].name.toUpperCase()} · {EXPEDITION_TIERS[expeditionTierIndex].name.toUpperCase()}</span><h2>Expedition trail</h2></div><small>BIOME LV {current.level}/50 · TIER LV {current.tierLevel}/1,000</small></div>
    <div className="world-grid"><section className="panel"><div className="panel-heading"><span><Map size={17}/> {biomes[biome].name.toUpperCase()}</span><small>BIOME {biome+1} · TIER {expeditionTierIndex+1}</small></div><div className="groups">{[0,1,2,3,4].map(i=><button className={group===i?"active":""} key={i} onClick={()=>{
      setGroup(i);setStage(expeditionTierIndex*STAGES_PER_TIER+biome*STAGES_PER_BIOME+i*10+1);
    }}>LV {i*10+1}–{(i+1)*10}</button>)}</div>
    <div className="stages">{Array.from({length:10},(_,i)=>{
      const n=expeditionTierIndex*STAGES_PER_TIER+biome*STAGES_PER_BIOME+group*10+i+1,e=encounters[n-1];
      return <button key={n} onClick={()=>setStage(n)} className={(stage===n?"picked ":"")+(e.boss?"boss":"")}><span>{n>save.stage?"🔒":e.boss?"👑":"🦖"}</span><b>LV {e.level}</b><small>{n<save.stage?"CLEARED":n===save.stage?"READY":"LOCKED"}</small></button>;
    })}</div><div className="panel-footer">Each tier has 1,000 stages · Guardian every 10 levels · Better rewards and tougher enemies at each tier</div></section>
    <section className="panel encounter"><div className="panel-heading"><span>ENCOUNTER {String(current.level).padStart(2,"0")}/50 · GLOBAL STAGE {money(current.global)}</span><small>{stage<save.stage?"✓ CLEARED":stage===save.stage?"● READY":"🔒 LOCKED"}</small></div><div className="encounter-art"><Portrait id={current.creature} name={current.enemy} prime={current.boss}/></div><h3>{current.name}</h3>{current.boss&&<div className="boss-label"><Crown size={13}/> GUARDIAN ENCOUNTER</div>}<small>HOSTILE CREATURE</small><div className="enemy-title"><Swords size={18}/>{current.enemy}</div>{current.mutation&&<div className="pb-encounter-mutation"><strong>☣ GENETIC ANOMALY · {current.mutation.kind}</strong><span>{current.mutation.description}</span><small>Special attack: {current.mutation.attackName} · Enhanced Guardian rewards</small></div>}<div className="meter-caption"><span>Enemy threat</span><b>{money(current.power)} PWR</b></div><div className="meter"><div style={{width:Math.min(100,current.power/20)+"%"}}/></div><div className="loot"><span><Coins size={15}/> +{money(current.reward)} Bones</span><span><Zap size={15}/> +{current.essence} Prime</span>{current.boss&&<span><Dna size={15}/> +{current.shards} repeat Shards</span>}</div>{current.boss&&stage>=save.stage&&<div className="first-clear-reward"><Crown size={15}/> FIRST CLEAR BONUS <b>+{money(current.firstClear.bones)} Bones · +{current.firstClear.essence} Prime · +{current.firstClear.shards} Shards</b></div>}<button className="primary" disabled={stage>save.stage} onClick={()=>startBattle(stage)}><Swords size={17}/>{stage>save.stage?"CLEAR PREVIOUS STAGE":"ENTER AUTO BATTLE"}<ChevronRight size={16}/></button>
    {stage<save.stage&&<div className="repeat-runs"><div className="repeat-title"><Flame size={15}/><b>REPEAT CLEARED STAGE</b><small>{stamina.value} stamina ready · 1 per run</small></div><div className="repeat-buttons"><button disabled={stamina.value<5} onClick={()=>sweepStage(5)}><b>5× RUN</b><small><Flame size={13}/> 5 stamina</small></button><button disabled={stamina.value<10} onClick={()=>sweepStage(10)}><b>10× RUN</b><small><Flame size={13}/> 10 stamina</small></button></div><div className="repeat-tip">Each sweep grants the stage's standard Bones and Prime rewards. Stamina restores every 5 minutes.</div></div>}
    <div className="pack-power"><Shield size={16}/> PACK POWER <b>{money(packPower)}</b>{expeditionAscension(save.stage)>1&&<small> · TIER ASCENSION ×{expeditionAscension(save.stage).toFixed(2)}</small>}</div></section></div>
   </>}
   {tab==="growth"&&<GrowthPage save={save} onTrain={train} onGrow={grow} onPrime={awaken}/>}
   {tab==="hatchery"&&<HatcheryPage save={save} onBreed={breedParents} onHatch={hatchBaby} onActivate={deployHatchling} onRename={renameBaby} now={tick}/>}
   {tab==="talents"&&<TalentPage save={save} onTalent={investTalent}/>}
   {tab==="hunts"&&<HuntsPage save={save} stamina={stamina} packPower={packPower} onHunt={fightTitan} onClaim={claimBiomeMastery}/>}
    {tab==="roster"&&<><div className="page-title"><span>THE SANCTUARY · BESTIARY</span><h1>DINOSAUR COLLECTION</h1><p>Recruit prehistoric creatures, master signature skills and select a battle party of up to three.</p></div><div className="stats"><div><b>{owned}</b><small>DINOSAURS OWNED · {species.length} SPECIES</small></div><div><b>{party.length}/3</b><small>ACTIVE PARTY</small></div><div><b>{money(packPower)}</b><small>PACK POWER</small></div></div><div className="filters"><div>{["All","Owned","EXPANDED ROSTER","Hybrids","Dinosaurs","Fliers","Oceans","Mammals","Deepwilds","Carnivore","Herbivore","Omnivore"].map(f=><button key={f} className={filter===f?"active":""} onClick={()=>setFilter(f)}>{f}</button>)}</div><label><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search dinosaurs"/></label></div><div className="roster">{visible.map(d=>{const s=speciesForDino(d),cost=recruitCost(s);return <article className="dino-card" key={d.id}><div className="dino-art"><Portrait id={speciesIdOf(d)} name={s.species} prime={isPrimeActive(d)}/>{!d.owned&&<div className="lock-overlay"><Lock size={19}/>{save.stage>=s.unlock?"RECRUITABLE":"UNLOCK AT LV "+s.unlock}</div>}</div><div className="dino-head"><small>{s.diet.toUpperCase()} · {s.role.toUpperCase()} <i>{s.rarity.toUpperCase()}</i></small>{s.id.startsWith("ark-")&&<small>PRIMALBOUND · {s.group.toUpperCase()}</small>}<h3>{d.name||s.name}</h3><p>{s.species}{d.generation?" · GEN "+d.generation:""}</p><small>{growthPercent(d)}% GROWTH {isPrimeActive(d)?" · PRIME":d.prime?" · PRIME DORMANT":""}{save.active.includes(d.id)?" · ACTIVE":""}</small></div><div className="growth-mini"><div className="growth-mini-bar"><div style={{width:growthPercent(d)+"%"}}/></div><span>{d.owned&&nextGrowthReward(d)?"NEXT: "+nextGrowthReward(d).at+"% "+nextGrowthReward(d).name:growthPercent(d)>=100?"FULLY GROWN":"GROW TO UNLOCK BOOSTS"}</span></div><div className="skill"><Zap size={14}/><span><b>{s.ability}</b><small>{s.skill.toUpperCase()} SPECIALITY</small></span></div><div className="stats-row"><span><Swords size={14}/> ATK {Math.round(effectiveGrowthStats(d).atk*growthBonuses(d).attack*geneBonuses(d).attack*mutationBonus(d).attack)+equipmentStats(d.id,save.inventory).attack}</span><span><Heart size={14}/> HP {Math.round(effectiveGrowthStats(d).hp*growthBonuses(d).hp*geneBonuses(d).hp*mutationBonus(d).hp)+equipmentStats(d.id,save.inventory).hp}</span></div>{d.owned?<><button disabled={growthPercent(d)>=MAX_GROWTH} onClick={()=>train(d.id)} className="small-action"><ArrowUpCircle size={15}/> {growthPercent(d)>=MAX_GROWTH?"100% · FULLY GROWN":"GROW +1% · "+money(growthCost(d))+" BONES"}</button><button onClick={()=>toggle(d.id)} className={"lineup "+(save.active.includes(d.id)?"in-party":"")}>{save.active.includes(d.id)?"✓ IN BATTLE PARTY":"+ ADD TO BATTLE PARTY"}</button></>:<button onClick={()=>recruit(d.id)} disabled={save.stage<s.unlock} className="small-action">{save.stage>=s.unlock?<>{s.group==="Hybrids"?"EVOLVE IN DNA LAB":"RECRUIT · "+money(cost)+" BONES"}</>:"REACH LEVEL "+s.unlock}</button>}</article>})}</div></>}
   {tab==="camp"&&<><div className="page-title"><span>YOUR RESOURCE OUTPOST</span><h1>IDLE EXPEDITIONS</h1><p>Assign your dinosaurs an activity. Rewards accrue while you're away, capped at eight hours.</p></div><section className="camp-summary panel"><div><strong>{yields.minutes} MIN</strong><small>UNCLAIMED IDLE TIME</small></div><div><strong>{money(yields.bones)}</strong><small>BONES READY</small></div><div><strong>{yields.herbs+yields.stones}</strong><small>MATERIALS READY</small></div><button className="primary" onClick={claimIdle}>CLAIM REWARDS <ChevronRight size={16}/></button></section><div className="section-title"><div><span>GATHERING</span><h2>Choose an expedition</h2></div><small>8h offline cap</small></div><div className="job-grid">{[{id:"fossils",icon:"🦴",title:"Fossil Quarry",desc:"10 Bones per minute"},{id:"forage",icon:"🌿",title:"Forager's Route",desc:"1 Herb per minute"},{id:"stone",icon:"⛏️",title:"Ancient Stone",desc:"1 Stone every 2 minutes"}].map(j=><button className={save.idle.job===j.id?"active":""} key={j.id} onClick={()=>chooseJob(j.id)}><span>{j.icon}</span><h3>{j.title}</h3><p>{j.desc}</p><b>{save.idle.job===j.id?"● ACTIVE":"ASSIGN TEAM →"}</b></button>)}</div><div className="section-title"><div><span>CRAFTING</span><h2>Equipment upgrades</h2></div></div><div className="craft-grid"><div className="panel"><h3>⚔ Razor Claws · +10% Damage / Tier</h3><p>Current level: {save.idle.claws} · Cost: 220 Bones + 5 Stone</p><button className="small-action" onClick={()=>craft("claws")}>CRAFT CLAWS</button></div><div className="panel"><h3>🛡 Scale Guard · +12% Health / Tier</h3><p>Current level: {save.idle.guard} · Cost: 180 Bones + 8 Herbs</p><button className="small-action" onClick={()=>craft("guard")}>CRAFT ARMOUR</button></div></div><p className="muted-note">Inventory: {save.idle.herbs} Herbs · {save.idle.stones} Stone. Idle progression in this prototype is calculated locally; server-verified progression will come with cloud accounts.</p></>}
   {tab==="equipment"&&<EquipmentPage save={save} onEquip={equipToDino} onAutoEquip={autoEquip} onUnequip={removeFromDino} onUpgrade={upgradeItem} onSalvage={salvageItem}/>}
    {tab==="mutations"&&<MutationsPage save={save} onMutate={applyTrait}/>}
    {tab==="genetics"&&<GeneticLab save={save} onRecover={claimPastDNA} onForge={evolveHybrid}/>}
    {tab==="dungeons"&&<DungeonsPage save={save} stamina={stamina} packPower={packPower} onEnter={enterChallenge}/>}
    {tab==="forge"&&<><div className="page-title"><span>ANCIENT ASCENSION</span><h1>PRIME FORGE</h1><p>Prime evolution requires at least 75% dinosaur growth and 10 Prime Essence. Permanent passives unlock automatically at 25%, 50% and 75%.</p></div><div className="forge-banner"><span>✦</span><div><h2>AWAKEN PRIME POWER</h2><p>Your mightiest creatures are waiting to ascend beyond the ancient world.</p></div><strong>{save.essence} ✦</strong></div><div className="roster">{save.dinos.filter(d=>d.owned).map(d=>{const s=speciesForDino(d);return <article className="dino-card" key={d.id}><div className="dino-art"><Portrait id={speciesIdOf(d)} name={s.species} prime={isPrimeActive(d)}/></div><div className="dino-head"><small>PRIME ASCENSION</small><h3>{d.name||s.name}</h3><p>{growthPercent(d)}% GROWTH · {s.species}{d.prime&&!isPrimeActive(d)?" · PRIME DORMANT":""}</p></div><button className="small-action" disabled={d.prime||growthPercent(d)<PRIME_GROWTH||save.essence<10} onClick={()=>awaken(d.id)}>{isPrimeActive(d)?"✦ AWAKENED":d.prime?"PRIME DORMANT UNTIL 75%":growthPercent(d)<PRIME_GROWTH?"LOCKED · "+(PRIME_GROWTH-growthPercent(d))+"% REMAINING":"ASCEND · 10 ESSENCE"}</button></article>})}</div></>}
   {tab==="legacy"&&<><div className="page-title"><span>JOURNAL OF THE ANCIENTS</span><h1>YOUR LEGACY</h1><p>Write your story across {encounters.length} encounters and the entire dinosaur collection.</p></div><div className="stats"><div><b>{money(save.wins)}</b><small>BATTLES WON</small></div><div><b>{Math.min(encounters.length,save.stage-1)}</b><small>STAGES CLEARED</small></div><div><b>{save.dinos.filter(isPrimeActive).length}</b><small>PRIME CREATURES</small></div></div><div className="milestones panel">{items.map(it=><div key={it.label}><Trophy size={22}/><b>{it.label}</b><span>{Math.min(it.target,it.value)} / {it.target} {it.value>=it.target?"✓":""}</span></div>)}</div><div className="daily-missions panel"><div className="daily-head"><h3>DAILY HUNTING CONTRACTS</h3><small>Resets at 00:00 UTC</small></div>{DAILY_MISSIONS.map(m=>{const value=Math.min(daily[m.key]||0,m.target),claimed=daily.claimed.includes(m.id);return <div className="daily-row" key={m.id}><Trophy size={22}/><div><strong>{m.name}</strong><small>{m.description}</small><div className="daily-meter"><div style={{width:(value/m.target*100)+"%"}}/></div></div><span>{value}/{m.target}</span><button disabled={claimed||value<m.target} onClick={()=>claimMission(m.id)}>{claimed?"✓ CLAIMED":"CLAIM"}</button></div>})}</div><div className="vip panel"><Crown size={28}/><div><h3>VIP AND SUPPORTER PACKAGES — PLANNED</h3><p>No purchases are enabled yet. We'll design fair cosmetics and supporter rewards later.</p></div></div><div className="save-tools panel"><h3>SAVE DATA TOOLS</h3><p>Download a backup or import an existing Primalbound JSON save. This protects progress until cloud accounts are implemented.</p><button onClick={exportSave}><Download size={16}/> EXPORT SAVE</button><button onClick={()=>fileRef.current?.click()}><Upload size={16}/> IMPORT SAVE</button><input ref={fileRef} hidden type="file" accept=".json,application/json" onChange={importSave}/><button className="restart" onClick={()=>{if(confirm("Permanently reset progress on this browser?")){setSave(newSave());chooseStage(1);setCombat(null);}}}><RotateCcw size={16}/> RESET CAMPAIGN</button></div></>}
  </div>
   {combat&&<BattlePresentation combat={combat} encounter={encounters[combat.index-1]} party={party} paused={paused} speed={speed} onSpeed={()=>setSpeed(v=>v===1?2:v===2?4:1)} onPause={()=>setPaused(v=>!v)} onClose={()=>combat.ended?setCombat(null):showMessage("Finish the fight first")} onContinue={()=>{if(combat.victory)chooseStage(Math.min(encounters.length,combat.index+1));setCombat(null);}} onStopAuto={()=>setCombat(x=>({...x,autoNext:null}))}/>}
  <AccountPanel cloud={cloud} save={save}/>
  {importNotice&&<div role={importNotice.ok?"status":"alert"} className={"save-import-notice "+(importNotice.ok?"success":"failure")}>
    <strong>{importNotice.ok?"SAVE IMPORT COMPLETE":"SAVE IMPORT NOT COMPLETED"}</strong>
    <span>{importNotice.text}</span>
    <button aria-label="Dismiss import notice" onClick={()=>setImportNotice(null)}>✕</button>
  </div>}
  {message&&<div role="status" className="toast">{message}</div>}
 </div>;
}
