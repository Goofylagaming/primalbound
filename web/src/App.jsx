import {dispatchMission,collectMissions,recallMission} from "./sanctuaryMissions.js";
import ActivityBoundary from "./ActivityBoundary.jsx";
import Portrait from "./CreaturePortrait.jsx";
import {observeJourney,claimJourney,pinJourney} from "./journey.js";
import {creditWeekly,creditGatheringContracts,claimWeekly,claimAllWeekly} from "./weeklyContracts.js";
import {collectGathering,selectGatheringActivity} from "./campSkills.js";
import React,{lazy,useCallback,useEffect,useRef,useState} from "react";
import {Swords,Map,Users,Pickaxe,Flame,Trophy,Menu,X,Shield,Zap,Heart,Coins,Gift,ChevronRight,ChevronLeft,Lock,CheckCircle2,Search,Download,Upload,Play,Pause,RotateCcw,Crown,Star,ArrowUpCircle,Leaf,Dna,Castle} from "lucide-react";
import {species,art,biomes,encounters,EXPEDITION_TIERS,STAGES_PER_TIER,STAGES_PER_BIOME,campaignPosition,expeditionAscension,money,recruitCost,newSave,idleYield,speciesForDino} from "./game.js";
import {settleStamina,staminaNextIn,repeatStage,canAutoAdvance,autoJourneyNext,DAILY_MISSIONS,dailyForNow,creditDaily,claimDaily,claimAllDaily,STAMINA_REGEN_MS,SWEEP_COUNTS} from "./progression.js";
import {expeditionCacheForTier,expeditionCacheProgress,claimReadyExpeditionCaches,claimExpeditionCache} from "./expeditionRewards.js";
import {takeCampRest,brewStamina,brewReadyIn,REST_AMOUNT,BREW_AMOUNT,BREW_HERBS,BREW_BONES} from "./staminaRecovery.js";
import {forgeHybrid,recoverPastDNA,grantMutantDNA,dnaAmount} from "./genetics.js";
import {acquireMutation,mutationBonus,combatPower} from "./endgame.js";
import {EncounterSetLoot} from "./EncounterSetLoot.jsx";
import {hasMutantLootCapacity} from "./equipmentCatalog.js";
import {growthBonuses,growthPercent,isPrimeActive,trainGrowth,trainGrowthBulk,awakenPrime,growthCost,MAX_GROWTH,PRIME_GROWTH,nextGrowthReward,effectiveGrowthStats} from "./growth.js";
import {assignTalent,talentBonuses,talentRegen,recordMastery,claimMastery,challengeTitan,titanPowerBonus} from "./legacySystems.js";
import {useCloudAccount} from "./cloudAccounts.js";
import {claimLoginReward} from "./dailyLogin.js";
import {OutpostSidebar,OutpostHeader,OutpostOverview} from "./OutpostUI.jsx";
import {bossDifficultyFor} from "./encounterMilestones.js";
import "./expeditionTiers.css";
import {loadDeviceSave,safeLocalStorage} from "./deviceSaveRecovery.js";

const BattlePresentation=lazy(()=>import("./BattlePresentation.jsx"));
const DeviceSaveRecoveryNotice=lazy(()=>import("./DeviceSaveRecoveryNotice.jsx"));
const AccountPanel=lazy(()=>import("./AccountPanel.jsx"));
const TrainingGroundsPage=lazy(()=>import("./TrainingGroundsPage.jsx"));
const JourneyJournal=lazy(()=>import("./JourneyJournal.jsx"));
const FieldContractsPage=lazy(()=>import("./FieldContractsPage.jsx"));
const CampPage=lazy(()=>import("./CampPage.jsx"));
const GeneticLab=lazy(()=>import("./GeneticLab.jsx"));
const EquipmentPage=lazy(()=>import("./EquipmentPage.jsx"));
const GrowthPage=lazy(()=>import("./GrowthPage.jsx"));
const HatcheryPage=lazy(()=>import("./HatcheryPage.jsx"));
const MutationsPage=lazy(()=>import("./EndgamePages.jsx").then(module=>({default:module.MutationsPage})));
const DungeonsPage=lazy(()=>import("./DungeonsPage.jsx"));
const TalentPage=lazy(()=>import("./LegacyPages.jsx").then(module=>({default:module.TalentPage})));
const HuntsPage=lazy(()=>import("./LegacyPages.jsx").then(module=>({default:module.HuntsPage})));
const SanctuaryPage=lazy(()=>import("./SanctuaryPage.jsx"));
const CreatureCodex=lazy(()=>import("./CreatureCodex.jsx"));
const ResourceGuidePage=lazy(()=>import("./ResourceGuidePage.jsx"));
const OperationsPage=lazy(()=>import("./OperationsPage.jsx"));
const DeviceRecoveryCopies=lazy(()=>import("./DeviceRecoveryCopies.jsx"));
const PrimeTrialsBoard=lazy(()=>import("./PrimeTrialsBoard.jsx"));

const SAVE_KEY="primalbound-independent-v2";
let combatEnginePromise=null;
let combatEngineModule=null;
let operationsControllerPromise=null;
function loadCombatEngine(){
 if(combatEngineModule)return Promise.resolve(combatEngineModule);
 if(!combatEnginePromise)combatEnginePromise=import("./combatV2.js").then(module=>{
  combatEngineModule=module;return module;
 }).catch(error=>{combatEnginePromise=null;throw error;});
 return combatEnginePromise;
}
function loadOperationsController(){
 if(!operationsControllerPromise)operationsControllerPromise=import("./operationsController.js").catch(error=>{operationsControllerPromise=null;throw error;});
 return operationsControllerPromise;
}
let dungeonControllerPromise=null;
function loadDungeonController(){
 if(!dungeonControllerPromise)dungeonControllerPromise=import("./dungeonController.js").catch(error=>{dungeonControllerPromise=null;throw error;});
 return dungeonControllerPromise;
}
export default function App(){
 const [startupSave]=useState(()=>loadDeviceSave(safeLocalStorage(),SAVE_KEY));
 const [deviceSaveRecovery,setDeviceSaveRecovery]=useState(startupSave.recovery);
 const [save,updateSave]=useState(()=>observeJourney(startupSave.save));
 // Record earned milestones in the same state transition as the triggering action.
 const setSave=useCallback(action=>updateSave(previous=>observeJourney(typeof action==="function"?action(previous):action)),[]);
 const cloud=useCloudAccount(save,setSave,SAVE_KEY,deviceSaveRecovery);
 const dungeonSaveRef=useRef(save);
 useEffect(()=>{dungeonSaveRef.current=save;},[save]);
 const [tab,setTab]=useState("overview");
 const [trainingStage,setTrainingStage]=useState(Math.min(encounters.length,save.stage));
 const [trainingTrialId,setTrainingTrialId]=useState(null);
 const [trainingDungeonId,setTrainingDungeonId]=useState(null);
 const [menuOpen,setMenuOpen]=useState(false);
 const closeMenu=useCallback(()=>setMenuOpen(false),[]);
 const [biome,setBiome]=useState(Math.min(biomes.length-1,campaignPosition(save.stage).biome));
 const [group,setGroup]=useState(campaignPosition(save.stage).group);
 const [stage,setStage]=useState(Math.max(1,Math.min(encounters.length,save.stage)));
 const [expeditionTierIndex,setExpeditionTierIndex]=useState(campaignPosition(save.stage).tierIndex);
 const [combat,setCombat]=useState(null);
 const [battlePreparing,setBattlePreparing]=useState(false);
 const battleStartLock=useRef(false);
 const [paused,setPaused]=useState(false);
 const [speed,setSpeed]=useState(1);
 const [tick,setTick]=useState(Date.now());
 const [message,setMessage]=useState("");
 const [importNotice,setImportNotice]=useState(null);
 const [migrationHidden,setMigrationHidden]=useState(()=>{try{return localStorage.getItem("primalbound-migration-hint-dismissed")==="yes";}catch{return false;}});
 const fileRef=useRef(null);
 const actionModules=useRef({equipment:null,crafting:null});
 // Guest and signed-in account backups are managed separately by useCloudAccount.
 useEffect(()=>{const timer=setInterval(()=>setTick(Date.now()),tab==="camp"?1000:5000);return()=>clearInterval(timer);},[tab]);
 const showMessage=(s)=>{setMessage(s);window.setTimeout(()=>setMessage(""),3300)};
 const loadActionModule=async kind=>{
  if(actionModules.current[kind])return actionModules.current[kind];
  try{
   const module=kind==="equipment"?await import("./equipment.js"):await import("./crafting.js");
   actionModules.current[kind]=module;
   return module;
  }catch{
   showMessage(kind==="equipment"?"Gear tools could not load. Please try again.":"Workshop tools could not load. Please try again.");
   return null;
  }
 };
 useEffect(()=>{
  if(tab==="camp")void loadActionModule("crafting");
  if(tab==="world"||tab==="dungeons"||tab==="equipment")void loadActionModule("equipment");
 },[tab]);
 const party=(save.formation||save.active).map(id=>save.dinos.find(d=>d.id===id&&d.owned)).filter(Boolean);
 const packPower=combatPower(party,save.idle,save.inventory,save.titans)*expeditionAscension(save.stage);
 const owned=save.dinos.filter(d=>d.owned).length;
 const current=encounters[Math.max(0,Math.min(encounters.length-1,stage-1))];
 const currentBossDifficulty=bossDifficultyFor(current);

 const stamina=settleStamina(save.stamina,tick);
 const staminaNext=staminaNextIn(save.stamina,tick);
 const daily=dailyForNow(save.daily,tick);
 const readyDaily=DAILY_MISSIONS.filter(m=>!daily.claimed.includes(m.id)&&(daily[m.key]||0)>=m.target).length;
 const [campView,setCampView]=useState("skills");
 function changeTab(key){setCampView(key==="facilities"?"facilities":"skills");setTab(key==="facilities"?"camp":key);setMenuOpen(false);window.scrollTo({top:0,behavior:"instant"});}
 function openDungeonPractice(id){setTrainingDungeonId(id);setTrainingTrialId(null);changeTab("training");}
 function openTraining(n){setTrainingDungeonId(null);setTrainingStage(n);setTrainingTrialId(null);changeTab("training");}
 function openPrimeTrialPractice(id){setTrainingDungeonId(null);setTrainingTrialId(id);changeTab("training");}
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
 async function breedParents(first,second){
  const {breedEgg}=await import("./breeding.js");
  const result=breedEgg(save,first,second,species,Date.now());
  if(!result.ok){showMessage(result.reason);return;}
  setSave(prev=>{const latest=breedEgg(prev,first,second,species,Date.now(),()=>0.25);if(!latest.ok)return prev;
    // Retain the exact inherited egg from the initial operation.
    return {...latest.save,hatchery:{...latest.save.hatchery,eggs:[...prev.hatchery.eggs,result.egg]}};
  });
  showMessage("Egg created! Visit the Hatchery when incubation finishes.");
 }
 async function hatchBaby(eggId){
  const {hatchEgg}=await import("./breeding.js");
  const now=Date.now(),result=hatchEgg(save,eggId,species,now);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(prev=>{const latest=hatchEgg(prev,eggId,species,now);return latest.ok?creditWeekly(latest.save,{type:"hatch",count:1},now):prev;});
  showMessage(result.child.name+" hatched! New dinosaur added to Sanctuary.");
 }
 async function renameBaby(id,name){
  const {renameOffspring}=await import("./breeding.js");
  const result=renameOffspring(save,id,name);
  if(!result.ok){showMessage(result.reason);return false;}
  setSave(prev=>{const changed=renameOffspring(prev,id,name);return changed.ok?changed.save:prev;});
  showMessage("Hatchling renamed successfully.");
  return true;
 }
 async function favoriteBreeder(id){const {toggleBreedingFavorite}=await import("./breeding.js");const result=toggleBreedingFavorite(save,id);if(!result.ok){showMessage(result.reason);return false;}setSave(prev=>{const next=toggleBreedingFavorite(prev,id);return next.ok?next.save:prev;});showMessage(result.favorite?"Added to favorite breeding stock.":"Removed from favorite breeding stock.");return true;}
 function deployHatchling(id){
  if(save.active.includes(id))return;
  toggle(id);
 }
 function manageMission(action){
  if(combat){showMessage("Close the battle before managing Sanctuary Missions.");return false;}
  const now=Date.now();
  const perform=state=>action.type==="dispatch"?dispatchMission(state,action.missionId,action.members,action.expected,species,now):action.type==="collect"?collectMissions(state,action.ids,now):action.type==="recall"?recallMission(state,action.id,action.expected,now):{ok:false,reason:"Unknown mission action."};
  const result=perform(save);
  if(!result.ok){showMessage(result.reason);return false;}
  setSave(previous=>{const next=perform(previous);return next.ok?next.save:previous;});
  showMessage(action.type==="dispatch"?"Team dispatched. Your active battle party is unchanged.":action.type==="recall"?"Companions recalled safely. No mission rewards were collected.":"Mission supplies collected. Companions are available again.");
  return true;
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
 async function growPrime(id,steps=1){
  const {trainPrimeGrowth}=await import("./primeGrowth.js"),now=Date.now();
  const before=trainPrimeGrowth(save,id,steps,now);
  if(!before.ok){showMessage(before.reason);return false;}
  setSave(previous=>{const next=trainPrimeGrowth(previous,id,steps,now);return next.ok?next.save:previous;});
  showMessage("Prime Growth reached "+before.totalTo+"% total growth · "+money(before.cost)+" Bones.");
  return true;
 }
 function recruit(id){const s=species.find(x=>x.id===id);if(!s)return;if(s.group==="Hybrids"){showMessage("Evolve this dinosaur in the DNA Laboratory.");changeTab("genetics");return;}const cost=recruitCost(s);if(save.stage<s.unlock){showMessage("Requires campaign level "+s.unlock);return;}if(save.bones<cost){showMessage("Need "+money(cost)+" Bones");return;}setSave(v=>({...v,bones:v.bones-cost,dinos:v.dinos.map(d=>d.id===id?{...d,owned:true}:d)}));showMessage(s.species+" recruited!");}
 async function toggle(id){
  if(combat){showMessage("Close the battle before changing your pack.");return;}
  const {togglePackMember}=await import("./packPresets.js");
  const result=togglePackMember(save,id);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const next=togglePackMember(previous,id);return next.ok?next.save:previous;});
 }
 async function managePreset(action){
  if(combat){showMessage("Close the battle before managing your packs.");return false;}
  const {storePackPreset,renamePackPreset,deletePackPreset,applyPackPreset}=await import("./packPresets.js");
  const perform=state=>{
   if(action.type==="store")return storePackPreset(state,action.name,action.members);
   if(action.type==="replace")return storePackPreset(state,action.name,action.members,action.id,action.expected);
   if(action.type==="rename")return renamePackPreset(state,action.id,action.name,action.expected);
   if(action.type==="delete")return deletePackPreset(state,action.id,action.expected);
   if(action.type==="apply")return applyPackPreset(state,action.id,action.expected);
   if(action.type==="move"){
    const order=state.formation||state.active;
    if(JSON.stringify(order)!==JSON.stringify(action.expected))return {ok:false,reason:"Formation changed. Review the pack before moving companions."};
    return {ok:true,save:{...state,formation:action.formation}};
   }
   return {ok:false,reason:"Unknown pack action."};
  };
  const result=perform(save);
  if(!result.ok){showMessage(result.reason);return false;}
  setSave(previous=>{const next=perform(previous);return next.ok?next.save:previous;});
  showMessage(action.type==="apply"?"Pack switched. Equipment and growth were kept.":action.type==="delete"?"Preset deleted. Your companions and active pack are unchanged.":action.type==="move"?"Formation updated.":"Pack preset saved.");
  return true;
 }

 function awaken(id){
  const outcome=awakenPrime(save,id);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const result=awakenPrime(previous,id);return result.ok?result.save:previous;});
  showMessage("PRIME AWAKENED! Permanent evolution unlocked.");
 }
 async function choosePrimeMastery(id){
  const api=await import("./primeTrials.js"),now=Date.now(),result=api.selectPrimeMastery(save,id,now);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const latest=api.selectPrimeMastery(previous,id,now);return latest.ok?latest.save:previous;});
  showMessage(id?"Prime Mastery equipped for Prime Trials.":"Prime Mastery unequipped.");
 }
 async function sweepStage(runs){
  const now=Date.now();
  const gear=await loadActionModule("equipment");
  if(!gear)return;
  const result=repeatStage(save,current,runs,now);
  const drops=result.ok?gear.rollEncounterLoot(current,runs):[];
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{
    const applied=repeatStage(previous,current,runs,now);
    return applied.ok?creditWeekly({...recordMastery(gear.awardGear(applied.save,drops),biomes[current.biome].id,runs),daily:creditDaily(previous.daily,{wins:runs,sweeps:runs})},{type:"battle",count:runs,biome:current.biome,mutant:!!current.mutation},now):previous;
  });
  showMessage(runs+"× CLEARED! +"+money(result.reward.bones)+" Bones"+(drops.length?" · "+drops.length+" gear drop"+(drops.length===1?"":"s"):""));
 }
 async function equipToDino(dinoId,uid){
  const gear=await loadActionModule("equipment");if(!gear)return;
  const outcome=gear.equipGear(save,dinoId,uid);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const latest=gear.equipGear(previous,dinoId,uid);return latest.ok?latest.save:previous;});
  showMessage("Equipment successfully fitted!");
 }
 async function autoEquip(dinoIds){
  const gear=await loadActionModule("equipment");if(!gear)return;
  const result=gear.autoEquipBest(save,dinoIds);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(prev=>{const latest=gear.autoEquipBest(prev,dinoIds);return latest.ok?latest.save:prev;});
  showMessage("AUTO EQUIP: "+result.equipped+" equipment slot"+(result.equipped===1?"":"s")+" improved!");
 }
 async function removeFromDino(dinoId,slot){
  const gear=await loadActionModule("equipment");if(!gear)return;
  const outcome=gear.unequipGear(save,dinoId,slot);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const latest=gear.unequipGear(previous,dinoId,slot);return latest.ok?latest.save:previous;});
  showMessage("Item returned to inventory.");
 }
 async function upgradeItem(uid){
  const gear=await loadActionModule("equipment");if(!gear)return;
  const outcome=gear.upgradeGear(save,uid);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const latest=gear.upgradeGear(previous,uid);return latest.ok?latest.save:previous;});
  showMessage("Item upgraded! +18% to base equipment stats per additional level.");
 }
 async function lockItem(uid,locked){
  const gear=await loadActionModule("equipment");if(!gear)return;
  const outcome=gear.setGearLocked(save,uid,locked);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const next=gear.setGearLocked(previous,uid,locked);return next.ok?next.save:previous;});
  showMessage(locked?"Item locked — protected from breakdown.":"Item unlocked.");
 }
 async function salvageItem(uid){
  const gear=await loadActionModule("equipment");if(!gear)return;
  const outcome=gear.salvageGear(save,uid);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const latest=gear.salvageGear(previous,uid);return latest.ok?latest.save:previous;});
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
 function claimJourneyRewards(selection){
  const result=claimJourney(save,selection);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const latest=claimJourney(previous,selection);return latest.ok?latest.save:previous;});
  showMessage(result.count+" journey reward(s) claimed · +"+money(result.reward.bones)+" Bones.");
 }
 function trackJourney(id){
  const result=pinJourney(save,id);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const latest=pinJourney(previous,id);return latest.ok?latest.save:previous;});
  showMessage(id?"Journey goal pinned to your Outpost.":"Journey goal unpinned.");
 }
 function claimDailyLogin(){
  const now=Date.now(),result=claimLoginReward(save,now);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const latest=claimLoginReward(previous,now);return latest.ok?latest.save:previous;});
  const parts=Object.entries(result.reward).map(([key,value])=>value+" "+({bones:"Bones",essence:"Prime",shards:"Shards",herbs:"Herbs",stones:"Stone"}[key]||key));
  showMessage("Day "+result.day+" login reward claimed · "+parts.join(" · "));
 }
 function claimContract(id,week){
  const now=Date.now(),result=claimWeekly(save,id,week,now);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const latest=claimWeekly(previous,id,week,now);return latest.ok?latest.save:previous;});
  showMessage(result.contract.name+" — weekly reward claimed!");
 }
 function claimContracts(week){
  const now=Date.now(),result=claimAllWeekly(save,week,now);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const latest=claimAllWeekly(previous,week,now);return latest.ok?latest.save:previous;});
  showMessage(result.count+" weekly rewards claimed!");
 }
 function claimMission(id){
  const outcome=claimDaily(save,id,Date.now());
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(s=>{const latest=claimDaily(s,id,Date.now());return latest.ok?latest.save:s;});
  showMessage("Daily mission completed! +"+money(outcome.reward.bones)+" Bones");
 }
 function claimReadyDaily(){
  const now=Date.now(),result=claimAllDaily(save,now);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const latest=claimAllDaily(previous,now);return latest.ok?latest.save:previous;});
  const parts=Object.entries(result.reward).map(([key,value])=>"+"+money(value)+" "+(key==="bones"?"Bones":key==="essence"?"Prime":"Shards"));
  showMessage(result.count+" daily rewards claimed · "+parts.join(" · "));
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
  if(kind==="brew"&&save.workshop?.tonics>0){drinkStoredTonic();return;}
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
 function claimReadyTierRewards(){
  const outcome=claimReadyExpeditionCaches(save);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(current=>{const latest=claimReadyExpeditionCaches(current);return latest.ok?latest.save:current;});
  const totals=outcome.rewards.reduce((sum,reward)=>({bones:sum.bones+reward.bones,essence:sum.essence+reward.essence,shards:sum.shards+reward.shards}),{bones:0,essence:0,shards:0});
  showMessage("Collected "+outcome.rewards.length+" tier caches: +"+money(totals.bones)+" Bones, +"+money(totals.essence)+" Prime, +"+money(totals.shards)+" Shards!");
 }
 function applyTrait(dinoId,traitId){
   const outcome=acquireMutation(save,dinoId,traitId,species);
   if(!outcome.ok){showMessage(outcome.reason);return;}
   if(!window.confirm("Permanently give "+(save.dinos.find(x=>x.id===dinoId)?.name||speciesForDino(save.dinos.find(x=>x.id===dinoId))?.name)+" "+outcome.mutation.name+"? This uses "+outcome.mutation.shards+" Mutation Shards and "+money(outcome.mutation.bones)+" Bones."))return;
   setSave(current=>{const latest=acquireMutation(current,dinoId,traitId,species);return latest.ok?latest.save:current;});
   showMessage(outcome.mutation.name+" successfully evolved!");
 }
 async function enterChallenge(dungeonId){
  if(combat||battlePreparing||battleStartLock.current){showMessage("Close the current battle before entering a dungeon.");return;}
  try{const api=await loadDungeonController();return api.enterDungeonExpedition(dungeonSaveRef.current,dungeonId,setSave,showMessage);}catch(error){showMessage(error.message||"Unable to enter dungeon.");}
 }
 async function startDungeonEncounter(id){try{const api=await loadDungeonController();await api.startDungeonEncounter({id,save,readSave:()=>dungeonSaveRef.current,combat,battleStartLock,setBattlePreparing,setSave,setCombat,setPaused,loadCombatEngine,showMessage});}catch(error){showMessage(error.message||"Unable to start dungeon floor.");}}
 async function collectDungeonExpedition(id){try{const api=await loadDungeonController();api.collectDungeonExpedition(dungeonSaveRef.current,id,setSave,showMessage);}catch(error){showMessage(error.message||"Unable to collect dungeon cargo.");}}
 async function dispatchFieldOperation(review){try{const api=await loadOperationsController();await api.dispatchFieldOperation(save,review,setSave,showMessage);}catch(error){showMessage(error.message||"Could not prepare this operation.");}}
 async function startOperationEncounter(id){try{const api=await loadOperationsController();await api.startOperationEncounter({id,save,combat,battleStartLock,setBattlePreparing,setSave,setCombat,setPaused,loadCombatEngine,showMessage});}catch(error){showMessage(error.message||"Unable to start operation encounter");}}
 async function extractFieldOperation(id){try{const api=await loadOperationsController();api.extractFieldOperation(save,id,setSave,showMessage);}catch(error){showMessage(error.message||"Could not extract operation cargo.");}}
 async function investResearch(id){try{const api=await loadOperationsController();api.investResearch(save,id,setSave,showMessage);}catch(error){showMessage(error.message||"Could not complete research.");}}
 async function startBattle(index,autoFromVictory=false){
  if(!Number.isInteger(index)||index<1||index>encounters.length||(index>save.stage&&!autoFromVictory)){showMessage("Clear the previous stage first");return;}
  if(!hasMutantLootCapacity(save,encounters[index-1])){showMessage("Free gear space before this mutant fight: two slots for a first clear, one for a replay. Your set drops need room.");return;}
  if(battleStartLock.current)return;
  battleStartLock.current=true;setBattlePreparing(true);
  try{
   if(!await loadActionModule("equipment"))return;
   const engine=await loadCombatEngine();
   setCombat(engine.createBattle(encounters[index-1],party,save));setPaused(false);
  }catch(error){showMessage(error.message||"Unable to start battle");}
  finally{battleStartLock.current=false;setBattlePreparing(false);}
 }
 async function startPrimeTrial(id){
  if(battleStartLock.current)return;
  battleStartLock.current=true;setBattlePreparing(true);
  try{
   const api=await import("./primeTrials.js"),now=Date.now(),prepared=api.beginPrimeTrial(save,id,encounters,now);
   if(!prepared.ok){showMessage(prepared.reason);return;}
   const engine=await loadCombatEngine();
   const initial=engine.createBattle(prepared.encounter,party,save);
   setSave(previous=>{const latest=api.beginPrimeTrial(previous,id,encounters,now);return latest.ok?latest.save:previous;});
   setCombat({...initial,primeTrialId:id,primeTrialEncounter:prepared.encounter,autoNext:null});setPaused(false);
  }catch(error){showMessage(error.message||"Unable to start Prime Trial");}
  finally{battleStartLock.current=false;setBattlePreparing(false);}
 }
 async function startPrimeFrontierHunt(id){
  try{const api=await import("./primeFrontier.js");await api.launchPrimeFrontierHunt({id,save,encounters,party,lock:battleStartLock,setBattlePreparing,setSave,setCombat,setPaused,showMessage});}
  catch(error){showMessage(error.message||"Unable to start Prime Frontier Hunt");}
 }
 useEffect(()=>{
  if(!combat||combat.ended||paused)return;
  const timer=setTimeout(async()=>{
   const e=combat.primeTrialEncounter||combat.primeFrontierEncounter||combat.dungeonEncounter||combat.operationEncounter||encounters[combat.index-1];
   const progressed=combatEngineModule.advanceBattle(combat,e);
   const won=progressed.ended&&progressed.victory,lost=progressed.ended&&!progressed.victory;
   if(combat.dungeonRunId&&progressed.ended){
    const api=await loadDungeonController();api.finishDungeonBattle(save,combat,progressed,setSave,setCombat,showMessage);return;
   }
   if(combat.operationId&&progressed.ended){
    const api=await loadOperationsController();api.finishOperationBattle(save,combat,progressed,won,setSave,setCombat,showMessage);return;
   }
   if(won&&combat.primeTrialId){
    const api=await import("./primeTrials.js"),completedAt=Date.now(),result=api.completePrimeTrial(save,combat.primeTrialId,completedAt);
    if(!result.ok){showMessage(result.reason);setCombat({...progressed,autoNext:null});return;}
    setSave(previous=>{const latest=api.completePrimeTrial(previous,combat.primeTrialId,completedAt);return latest.ok?latest.save:previous;});
    const reward=result.reward,award=result.firstClear?"FIRST CLEAR":"REPEAT CLEAR";
    const remaining=Math.max(0,api.PRIME_TRIAL_REPEAT_REWARD_LIMIT-(result.save.primeTrials?.repeatClaims?.[combat.primeTrialId]||0));
    const line=award+" · +"+money(reward.bones)+" Bones · +"+reward.essence+" Prime · +"+reward.shards+" Shards"+(result.repeatRewardEligible?" · "+remaining+" weekly repeat rewards left":"");
    setCombat({...progressed,feed:[...progressed.feed,line].slice(-8),autoNext:null,lootDrops:[],trialReward:reward,trialFirstClear:result.firstClear});
    showMessage("Prime Trial cleared! "+line);return;
   }
   if(won&&combat.primeFrontierId){
    const api=await import("./primeFrontier.js");api.finishPrimeFrontierBattle({save,combat,progressed,encounters,setSave,setCombat,showMessage});return;
   }

   if(won){
    const gear=actionModules.current.equipment;
    if(!gear){showMessage("Gear rewards are not ready. Please restart this fight.");setCombat({...progressed,autoNext:null});return;}
    const completedAt=Date.now();
    const next=encounters[combat.index];
    const nextAuto=autoJourneyNext(combat.index,save.stage,next,packPower,save.autoAdvance,save.autoMode);
    const firstClear=e.global>=save.stage;
    const drops=[...gear.rollEncounterLoot(e,1),...(firstClear?gear.firstClearGuardianGear(e):[])];
    const reward=firstClear?e.firstClear:{bones:0,essence:0,shards:0};
    const lines=[...progressed.feed];
    if(firstClear&&e.mutation)lines.push("DNA RESEARCH: +"+dnaAmount(e)+" fragments (first clear only)");
    if(firstClear&&e.boss)lines.push("FIRST CLEAR BONUS: +"+money(reward.bones)+" Bones, +"+reward.essence+" Prime, +"+reward.shards+" Shards");
    if(drops.length)lines.push("Found "+drops.map(x=>gear.gearDefinition(x.baseId)?.name).join(", ")+"!");
    if(nextAuto)lines.push("Auto-advance: next stage ready!");
    setSave(prev=>{
     const first=e.global>=prev.stage,bonus=first?e.firstClear:{bones:0,essence:0,shards:0};
     const rewardSave=gear.awardGear({...prev,wins:prev.wins+1,stage:Math.max(prev.stage,e.global+1),
      bones:prev.bones+e.reward+bonus.bones,essence:prev.essence+e.essence+bonus.essence,
      shards:(prev.shards||0)+e.shards+bonus.shards,daily:creditDaily(prev.daily,{wins:1})},drops);
     const dna=first?grantMutantDNA(rewardSave,e):{ok:false};
     return creditWeekly(recordMastery(dna.ok?dna.save:rewardSave,biomes[e.biome].id,1),{type:"battle",count:1,biome:e.biome,mutant:!!e.mutation},completedAt);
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
 // Capture time once; functional updates revalidate the latest save without side effects.
 function applyCampOperation(operation,message){
  const outcome=operation(save);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const next=operation(previous);return next.ok?next.save:previous;});
  setTick(Date.now());showMessage(message(outcome));
 }
 function buildFacility(operation){if(combat){showMessage("Close the battle before building.");return;}applyCampOperation(operation,r=>r.facility.name+" upgraded to tier "+r.level+".");}
 function claimIdle(){const now=Date.now();applyCampOperation(s=>creditGatheringContracts(s,collectGathering(s,now),now),r=>"Collected "+r.preview.cycles+" cycles · +"+r.preview.xp+" skill XP.");}
 function chooseActivity(id){const now=Date.now();applyCampOperation(s=>creditGatheringContracts(s,selectGatheringActivity(s,id,now),now),()=>"Gathering assigned. Earned supplies and partial progress kept.");}
 async function queueCraft(id,quantity,review=null){
  const now=Date.now(),serial=save.workshop?.serial??0;
  const crafting=await loadActionModule("crafting");if(!crafting)return;
  applyCampOperation(s=>crafting.startCrafting(s,id,quantity,now,serial,review),r=>"Queued "+r.job.quantity+" × "+r.quote.recipe.name+". Materials reserved now.");
 }
 async function trackCraft(id,quantity){
  const crafting=await loadActionModule("crafting");if(!crafting)return;
  applyCampOperation(s=>crafting.setCraftingGoal(s,id,quantity),()=>id?"Crafting goal tracked. No materials reserved.":"Crafting goal cleared.");
 }
 async function claimCraft(id){
  const now=Date.now();
  const crafting=await loadActionModule("crafting");if(!crafting)return;
  applyCampOperation(s=>{const result=crafting.collectCrafting(s,id,now);return result.ok?{...result,save:creditWeekly(result.save,{type:"craft",count:result.quantity,completedAt:result.completedAt},now)}:result;},r=>"Collected "+r.quantity+" × "+r.recipe.name+" · +"+r.xp+" Crafting XP.");
 }
 async function cancelCraft(id){
  const crafting=await loadActionModule("crafting");if(!crafting)return;
  applyCampOperation(s=>crafting.cancelCrafting(s,id),()=>"Order cancelled. All reserved materials returned; no XP granted.");
 }
 async function drinkStoredTonic(){
  const now=Date.now();
  const crafting=await loadActionModule("crafting");if(!crafting)return;
  applyCampOperation(s=>crafting.useCraftedTonic(s,now),r=>"Stored tonic used: +"+r.gained+" stamina.");
 }
  function exportSave(){const filename="primalbound-device-save.json",contents=JSON.stringify({...save,exportedAt:new Date().toISOString()},null,2);const blob=new Blob([contents],{type:"application/json"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);return filename;}
 function downloadRecoveryCopy(raw,filename){
  if(typeof raw!=="string")return false;
  const blob=new Blob([raw],{type:"text/plain;charset=utf-8"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);
  return true;
 }
 function exportUnreadableSave(){
  if(!deviceSaveRecovery||typeof deviceSaveRecovery.raw!=="string")return false;
  downloadRecoveryCopy(deviceSaveRecovery.raw,"primalbound-unreadable-save.txt");
  setDeviceSaveRecovery(value=>value?{...value,downloaded:true}:null);
  return true;
 }
  async function importSave(event){
    const file=event.target.files?.[0];
    if(!file)return;
    try{
      if(file.size>1000000)throw new Error("Save exceeds the 1 MB import limit.");
      const rawText=await file.text();
      const source=JSON.parse(rawText);
      const {inspectSaveImport}=await import("./saveTransfer.js");
      const {restored,summary,warning}=inspectSaveImport(source,rawText);
      if(restored.flootMigration&&cloud.connected)throw Error("Sign out before importing a Floot save. Then sign in and review which campaign to keep; an existing cloud campaign will not be replaced automatically.");
      const action=cloud.connected?"Your account is connected to cloud saving, so importing will replace its current progress. ":"";
      const message=(warning?warning+"\n\n":"")+action+"Import "+file.name+"?\n\nStage: "+summary.stage+" (currently "+save.stage+")\nDinosaurs: "+summary.dinosaurs+"\nBones: "+money(summary.bones)+"\n\nA local backup of your current save will be kept.";
      if(!window.confirm(message)){
        setImportNotice({ok:false,text:"Import cancelled. Your current save was not replaced."});return;
      }
      await cloud.commitDeviceSaveImport(restored);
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
 const tierCacheProgress=expeditionCacheProgress(save);
 const readyTierCacheCount=tierCacheProgress.filter(cache=>cache.status==="ready").length;
 const tierCacheReady=save.stage>tierCache.max;
 const tierCacheClaimed=(save.claimed||[]).includes(tierCache.key);
 const items=[{label:"FIRST VICTORY",target:1,value:save.wins},{label:"TRAILBLAZER",target:50,value:save.stage-1},{label:"BIOME CONQUEROR",target:encounters.length,value:save.stage-1},{label:"SANCTUARY KEEPER",target:15,value:owned},{label:"PRIME AWAKENING",target:1,value:save.dinos.filter(isPrimeActive).length},{label:"GENETICIST",target:3,value:save.dinos.reduce((sum,d)=>sum+(d.mutations||[]).length,0)},{label:"DUNGEON DELVER",target:5,value:Object.values(save.dungeons?.clears||{}).reduce((a,b)=>a+b,0)}];
 return <div className="shell outpost-shell">
  <a className="op-skip" href="#outpost-content">Skip to game content</a>
  <OutpostSidebar tab={tab} save={save} now={tick} open={menuOpen} onClose={closeMenu} onNavigate={changeTab}/>
  <main className="main" id="outpost-content" tabIndex={-1}>
  <OutpostHeader tab={tab} save={save} now={tick} cloud={cloud} open={menuOpen} onMenu={()=>setMenuOpen(v=>!v)} onNavigate={changeTab} onExport={exportSave}/>
    {deviceSaveRecovery&&<React.Suspense fallback={<div className="device-save-recovery" role="alert">Protecting saved progress…</div>}><DeviceSaveRecoveryNotice recovery={deviceSaveRecovery} onDownload={exportUnreadableSave} onContinue={()=>setDeviceSaveRecovery(null)}/></React.Suspense>}
   {tab==="legacy"&&<React.Suspense fallback={null}><DeviceRecoveryCopies saveKey={SAVE_KEY} currentSave={save} cloud={cloud}/></React.Suspense>}
   <ActivityBoundary key={tab} label={tab==="training"?"Training Grounds":tab==="roster"?"Sanctuary":tab==="equipment"?"Armoury":tab==="camp"?"Homestead":tab==="journal"?"Journey Journal":tab==="contracts"?"Field Contracts":tab==="operations"?"Expedition Operations":tab} onHome={()=>changeTab("overview")} onExport={exportSave}>
   {tab==="overview"&&<OutpostOverview save={save} now={tick} cloud={cloud} party={party} packPower={packPower} onNavigate={changeTab} onContinue={()=>{chooseStage(Math.min(encounters.length,save.stage));changeTab("world");}} onCollect={claimIdle} onRecover={recoverEnergy} onClaimMission={claimMission} onClaimLogin={claimDailyLogin}/>}
   {tab==="resources"&&<ResourceGuidePage save={save} onNavigate={changeTab}/>}
   {tab==="operations"&&<React.Suspense fallback={<div role="status" className="toast">Opening expedition operations…</div>}><OperationsPage save={save} onDispatch={dispatchFieldOperation} onStartNode={startOperationEncounter} onExtract={extractFieldOperation} onResearch={investResearch} onRecover={operations=>setSave(previous=>previous.operations?.active?.nodeStarted?{...previous,operations}:previous)} battleActive={Boolean(combat)||battlePreparing}/></React.Suspense>}
   {typeof window!=="undefined"&&window.location.pathname.startsWith("/primalbound")&&save.stage<=1&&!migrationHidden&&<div className="migration-banner">
    <div><strong>Played Primalbound on the old Render website?</strong><p>Progress is stored per website address. Export your save from the old site, then import it here under Legacy. Your progress has not automatically transferred.</p>
    <div className="migration-actions"><a href="https://primalbound-web-preview.onrender.com/" target="_blank" rel="noopener noreferrer">OPEN OLD GAME ↗</a><button onClick={()=>changeTab("legacy")}>GO TO SAVE IMPORT</button></div></div>
    <button aria-label="Dismiss save migration reminder" className="migration-dismiss" onClick={()=>{setMigrationHidden(true);localStorage.setItem("primalbound-migration-hint-dismissed","yes");}}>✕</button>
   </div>}
   {tab==="world"&&<>
    <section className="hero" style={{backgroundImage:biome<art.biome.length?`linear-gradient(90deg,rgba(6,22,14,.97),rgba(9,26,16,.76) 48%,rgba(9,26,16,.07)),url("${art.biome[biome]}")`:`radial-gradient(circle at 80% 30%,hsl(${(biome*44)%360} 35% 30%),transparent 56%),linear-gradient(130deg,#101b17,hsl(${(biome*44)%360} 35% 14%),#08130d)`}}><div><span className="eyebrow">EXPEDITION TIER {expeditionTierIndex+1} · BIOME {biome+1}</span><h1>{biomes[biome].name.toUpperCase()}</h1><p>{biomes[biome].subtitle}. Lead a pack of ancient creatures through 50 encounters and mighty guardians. Each expedition tier contains 1,000 levels across all 20 biomes.</p><div className="hero-tags"><span>🌍 {biomes.length} BIOMES</span><span>⚔ {encounters.length} LEVELS</span><span>🦖 {species.length} SPECIES</span></div></div></section>
    <section className="panel stamina-recovery" aria-label="Recover stamina"><div className="stamina-recovery-copy"><strong><Flame size={18}/> STAMINA RECOVERY · {stamina.value}/100</strong><small>1 free stamina every {STAMINA_REGEN_MS/60000} minutes · {stamina.value===100?"Full":Math.ceil(staminaNext/60000)+" min to next point"}</small></div>
      <button disabled={stamina.value>=100||save.recovery?.day===new Date(tick).toISOString().slice(0,10)} onClick={()=>recoverEnergy("rest")}>🌿 DAILY REST +{REST_AMOUNT}</button>
      <button disabled={stamina.value>=100||brewReadyIn(save,tick)>0||(!(save.workshop?.tonics>0)&&(save.idle.herbs<BREW_HERBS||save.bones<BREW_BONES))} onClick={()=>recoverEnergy("brew")}>🧪 HERB TONIC +{BREW_AMOUNT}<small>{brewReadyIn(save,tick)>0?"Ready in "+Math.ceil(brewReadyIn(save,tick)/60000)+" min":save.workshop?.tonics>0?"Use stored tonic ("+save.workshop.tonics+")":BREW_HERBS+" Herbs + "+BREW_BONES+" Bones"}</small></button>
     </section>
    <div className="world-settings"><div><Star size={17}/><span><b>AUTO-ADVANCE</b><small>Continue after a victory when your pack power exceeds the next stage's threat.</small></span></div><button type="button" role="switch" aria-checked={save.autoAdvance} className={save.autoAdvance?"enabled":""} onClick={()=>setSave(s=>({...s,autoAdvance:!s.autoAdvance}))}>{save.autoAdvance?"ON":"OFF"}</button></div>
    <section className="panel auto-modes"><div><strong>AUTO JOURNEY</strong><small>Continuous mode keeps fighting until your pack is defeated, even if the next stage is stronger. Cautious mode advances only when pack power exceeds the next enemy. Both stop at stage 10,000.</small></div>
      <div><button className={save.autoMode!=="continuous"?"selected":""} onClick={()=>setSave(s=>({...s,autoMode:"cautious"}))}>CAUTIOUS</button><button className={save.autoMode==="continuous"?"selected":""} onClick={()=>setSave(s=>({...s,autoMode:"continuous"}))}>CONTINUOUS</button></div></section>
    <div className="section-title"><div><span>THE GREAT EXPEDITIONS · {EXPEDITION_TIERS.length} × 1,000 LEVELS</span><h2>Choose your expedition tier</h2></div><small>{money(Math.min(encounters.length,save.stage-1))}/{money(encounters.length)} cleared</small></div>
    <div className="expedition-tiers">{EXPEDITION_TIERS.map((tier,i)=>{
      const cleared=Math.max(0,Math.min(STAGES_PER_TIER,save.stage-tier.min));
      return <button key={tier.id} className={(expeditionTierIndex===i?"selected ":"")+(save.stage<tier.min?"locked":"unlocked")} onClick={()=>changeTier(i)}>
       <span className="tier-index">{String(tier.id).padStart(2,"0")}</span><span><strong>{tier.name.toUpperCase()}</strong><small>{tier.title} · LEVELS {money(tier.min)}–{money(tier.max)}</small><small>{cleared}/1,000 cleared · {tier.id===1?"WILDLANDS REWARDS":"BONES ×"+tier.rewardMultiplier.toFixed(2)+" · RANK BONUSES"}</small></span>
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
         <button disabled={selected} onClick={()=>changeTier(cache.tierId-1)}>{selected?"VIEWING":"VIEW TIER"}</button>
        </article>;
       })}
      </div>
    </details>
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
      return <button key={n} onClick={()=>setStage(n)} title={e.milestone.label} className={(stage===n?"picked ":"")+(e.boss?"boss":"")}><span>{n>save.stage?"🔒":e.milestone.icon}</span><b>LV {e.level}</b><small>{n<save.stage?"CLEARED":n===save.stage?"READY":"LOCKED"}</small></button>;
    })}</div><div className="panel-footer">Each tier has 1,000 stages · Elite every 10 · Mini-boss every 50 · Major Boss every 100 · Biome Guardian at 500 · Tier Apex at 1,000</div></section>
    <section className="panel encounter"><div className="panel-heading"><span>ENCOUNTER {String(current.level).padStart(2,"0")}/50 · GLOBAL STAGE {money(current.global)}</span><small>{stage<save.stage?"✓ CLEARED":stage===save.stage?"● READY":"🔒 LOCKED"}</small></div><div className="encounter-art"><Portrait id={current.creature} name={current.enemy} prime={current.boss}/></div><h3>{current.name}</h3>{current.boss&&<div className="boss-label"><Crown size={13}/> {current.milestone.label.toUpperCase()}</div>}<small>HOSTILE CREATURE</small><div className="enemy-title"><Swords size={18}/>{current.enemy}</div>{current.mutation&&<div className="pb-encounter-mutation"><strong>☣ GENETIC ANOMALY · {current.mutation.kind}</strong><span>{current.mutation.description}</span><small>Special attack: {current.mutation.attackName} · Enhanced Guardian rewards</small></div>}{current.boss&&<div className="pb-encounter-mechanic"><strong>✦ {current.milestone.mechanic.name}</strong><span>{current.milestone.mechanic.description}</span><small>Enemy Health ×{currentBossDifficulty.healthMultiplier.toFixed(2)} · attack ×{currentBossDifficulty.attackMultiplier.toFixed(2)}{currentBossDifficulty.rewardMultiplier>1?" · boss rewards ×"+currentBossDifficulty.rewardMultiplier.toFixed(2):""}</small></div>}<EncounterSetLoot encounter={current}/><button className="practice-encounter-link" onClick={()=>openTraining(current.global)}><Shield size={15}/>PRACTISE THIS ENCOUNTER · NO COST</button><div className="meter-caption"><span>Enemy threat</span><b>{money(current.power)} PWR</b></div><div className="meter"><div style={{width:Math.min(100,current.power/20)+"%"}}/></div><div className="loot"><span><Coins size={15}/> +{money(current.reward)} Bones</span><span><Zap size={15}/> +{current.essence} Prime</span>{current.boss&&<span><Dna size={15}/> +{current.shards} repeat Shards</span>}</div>{current.boss&&stage>=save.stage&&<div className="first-clear-reward"><Crown size={15}/> FIRST CLEAR BONUS <b>+{money(current.firstClear.bones)} Bones · +{current.firstClear.essence} Prime · +{current.firstClear.shards} Shards</b></div>}<button className="primary" disabled={stage>save.stage||battlePreparing} onClick={()=>startBattle(stage)}><Swords size={17}/>{stage>save.stage?"CLEAR PREVIOUS STAGE":battlePreparing?"PREPARING BATTLE…":"ENTER AUTO BATTLE"}<ChevronRight size={16}/></button>
    {stage<save.stage&&<div className="repeat-runs"><div className="repeat-title"><Flame size={15}/><b>REPEAT CLEARED STAGE</b><small>{stamina.value} stamina ready · 1 per run</small></div><div className="repeat-buttons">{SWEEP_COUNTS.map(runs=><button key={runs} disabled={stamina.value<runs} onClick={()=>sweepStage(runs)}><b>{runs}× RUN</b><small><Flame size={13}/> {runs} stamina</small></button>)}</div><div className="repeat-tip">Each sweep grants the stage's standard Bones and Prime rewards. Stamina restores every {STAMINA_REGEN_MS/60000} minutes.</div></div>}
    <div className="pack-power"><Shield size={16}/> PACK POWER <b>{money(packPower)}</b>{expeditionAscension(save.stage)>1&&<small> · TIER ASCENSION ×{expeditionAscension(save.stage).toFixed(2)}</small>}</div></section></div>
   </>}
   {tab==="growth"&&<GrowthPage save={save} onTrain={train} onGrow={grow} onPrime={awaken} onPrimeGrow={growPrime}/>}
   {tab==="hatchery"&&<HatcheryPage save={save} onBreed={breedParents} onHatch={hatchBaby} onActivate={deployHatchling} onRename={renameBaby} onFavorite={favoriteBreeder} now={tick}/>}
   {tab==="talents"&&<TalentPage save={save} onTalent={investTalent}/>}
   {tab==="hunts"&&<HuntsPage save={save} stamina={stamina} packPower={packPower} onHunt={fightTitan} onClaim={claimBiomeMastery}/>}
   {tab==="codex"&&<CreatureCodex save={save} onNavigate={changeTab}/>}
   {tab==="roster"&&<SanctuaryPage save={save} packPower={packPower} onTrain={train} onToggle={toggle} onRecruit={recruit} onPresetAction={managePreset} battleActive={Boolean(combat)} now={tick} onMissionAction={manageMission}/>}
   {tab==="training"&&<TrainingGroundsPage save={save} initialStage={trainingStage} initialTrialId={trainingTrialId} initialDungeonId={trainingDungeonId} onInspect={n=>{chooseStage(n);changeTab("world");}} onNavigate={changeTab}/>}
   {tab==="journal"&&<JourneyJournal save={save} now={tick} onClaim={claimJourneyRewards} onPin={trackJourney} onNavigate={changeTab}/>}
   {tab==="contracts"&&<FieldContractsPage save={save} now={tick} onClaim={claimContract} onClaimAll={claimContracts} onNavigate={changeTab} onSurvey={n=>{chooseStage(n);changeTab("world");}}/>}
   {tab==="camp"&&<CampPage save={save} now={tick} view={campView} onView={setCampView} onBuild={buildFacility} onSelect={chooseActivity} onCollect={claimIdle} onQueue={queueCraft} onGoal={trackCraft} onClaim={claimCraft} onCancel={cancelCraft} onTonic={drinkStoredTonic}/>}
   {tab==="equipment"&&<EquipmentPage save={save} onEquip={equipToDino} onAutoEquip={autoEquip} onUnequip={removeFromDino} onUpgrade={upgradeItem} onSalvage={salvageItem} onSetLock={lockItem} onNavigate={changeTab} onFindBoss={n=>{chooseStage(n);changeTab("world");}}/>}
    {tab==="mutations"&&<MutationsPage save={save} onMutate={applyTrait}/>}
    {tab==="genetics"&&<GeneticLab save={save} onRecover={claimPastDNA} onForge={evolveHybrid}/>}
    {tab==="dungeons"&&<DungeonsPage onPractice={openDungeonPractice} save={save} stamina={stamina} packPower={packPower} onEnter={enterChallenge} onStartFloor={startDungeonEncounter} onCollect={collectDungeonExpedition} battleActive={Boolean(combat)||battlePreparing}/>}
    {tab==="forge"&&<><div className="page-title"><span>ANCIENT ASCENSION</span><h1>PRIME FORGE</h1><p>Prime evolution requires at least 75% dinosaur growth and 10 Prime Essence. Permanent passives unlock automatically at 25%, 50% and 75%.</p></div><div className="forge-banner"><span>✦</span><div><h2>AWAKEN PRIME POWER</h2><p>Your mightiest creatures are waiting to ascend beyond the ancient world.</p></div><strong>{save.essence} ✦</strong></div><div className="roster">{save.dinos.filter(d=>d.owned).map(d=>{const s=speciesForDino(d);return <article className="dino-card" key={d.id}><div className="dino-art"><Portrait id={d.speciesId||d.id} name={s.species} prime={isPrimeActive(d)}/></div><div className="dino-head"><small>PRIME ASCENSION</small><h3>{d.name||s.name}</h3><p>{growthPercent(d)}% GROWTH · {s.species}{d.prime&&!isPrimeActive(d)?" · PRIME DORMANT":""}</p></div><button className="small-action" disabled={d.prime||growthPercent(d)<PRIME_GROWTH||save.essence<10} onClick={()=>awaken(d.id)}>{isPrimeActive(d)?"✦ AWAKENED":d.prime?"PRIME DORMANT UNTIL 75%":growthPercent(d)<PRIME_GROWTH?"LOCKED · "+(PRIME_GROWTH-growthPercent(d))+"% REMAINING":"ASCEND · 10 ESSENCE"}</button></article>})}</div><PrimeTrialsBoard save={save} stamina={stamina} now={tick} onStart={startPrimeTrial} onStartFrontier={startPrimeFrontierHunt} onPractice={openPrimeTrialPractice} onSelectMastery={choosePrimeMastery} battleActive={Boolean(combat)||battlePreparing}/></>}
   {tab==="legacy"&&<><div className="page-title"><span>JOURNAL OF THE ANCIENTS</span><h1>YOUR LEGACY</h1><p>Write your story across {encounters.length} encounters and the entire dinosaur collection.</p></div><div className="stats"><div><b>{money(save.wins)}</b><small>BATTLES WON</small></div><div><b>{Math.min(encounters.length,save.stage-1)}</b><small>STAGES CLEARED</small></div><div><b>{save.dinos.filter(isPrimeActive).length}</b><small>PRIME CREATURES</small></div></div><div className="milestones panel">{items.map(it=><div key={it.label}><Trophy size={22}/><b>{it.label}</b><span>{Math.min(it.target,it.value)} / {it.target} {it.value>=it.target?"✓":""}</span></div>)}</div><div className="daily-missions panel"><div className="daily-head"><h3>DAILY HUNTING CONTRACTS</h3><button type="button" className="daily-claim-all" disabled={!readyDaily} aria-label={"Claim "+readyDaily+" ready daily rewards"} onClick={claimReadyDaily}><Gift size={15}/>CLAIM READY ({readyDaily})</button><small>Resets at 00:00 AEST</small></div>{DAILY_MISSIONS.map(m=>{const value=Math.min(daily[m.key]||0,m.target),claimed=daily.claimed.includes(m.id);return <div className="daily-row" key={m.id}><Trophy size={22}/><div><strong>{m.name}</strong><small>{m.description}</small><div className="daily-meter"><div style={{width:(value/m.target*100)+"%"}}/></div></div><span>{value}/{m.target}</span><button disabled={claimed||value<m.target} onClick={()=>claimMission(m.id)}>{claimed?"✓ CLAIMED":"CLAIM"}</button></div>})}</div><div className="vip panel"><Crown size={28}/><div><h3>VIP AND SUPPORTER PACKAGES — PLANNED</h3><p>No purchases are enabled yet. We'll design fair cosmetics and supporter rewards later.</p></div></div><div className="save-tools panel"><h3>SAVE DATA TOOLS</h3><p><a href="./migration.html">Move your save from Floot</a> · <a href={window.location.hostname==="primalbound-web-route-staging.onrender.com"?"./wiki/":"https://primalboundgame.com/web/wiki/"}>Web player guide</a></p>{save.flootMigration&&<p>Original Floot save retained. <button onClick={()=>downloadRecoveryCopy(save.flootMigration.original,"primalbound-original-floot-save.json")}>DOWNLOAD ORIGINAL FLOOT SAVE</button></p>}<p>Download a backup or import an existing Primalbound JSON save. Keep a personal backup alongside your local or cloud save.</p><button onClick={exportSave}><Download size={16}/> EXPORT SAVE</button><button onClick={()=>fileRef.current?.click()}><Upload size={16}/> IMPORT SAVE</button><input ref={fileRef} hidden type="file" accept=".json,application/json" onChange={importSave}/><button className="restart" onClick={()=>{if(confirm("Permanently reset progress on this browser?")){setSave(newSave());chooseStage(1);setCombat(null);}}}><RotateCcw size={16}/> RESET CAMPAIGN</button></div></>}
   </ActivityBoundary>
  </main>
   {combat&&<React.Suspense fallback={<div role="status" className="toast">Preparing battle…</div>}><BattlePresentation combat={combat} encounter={combat.primeTrialEncounter||combat.primeFrontierEncounter||combat.dungeonEncounter||combat.operationEncounter||encounters[combat.index-1]} party={combat.dungeonParty||combat.operationParty||party} paused={paused} speed={speed} onSpeed={()=>setSpeed(v=>v===1?2:v===2?4:1)} onPause={()=>setPaused(v=>!v)} onClose={()=>combat.ended?setCombat(null):showMessage("Finish the fight first")} onContinue={()=>{if(combat.victory&&!combat.primeTrialId&&!combat.primeFrontierId&&!combat.operationId&&!combat.dungeonRunId)chooseStage(Math.min(encounters.length,combat.index+1));setCombat(null);}} onStopAuto={()=>setCombat(x=>({...x,autoNext:null}))}/></React.Suspense>}
  {cloud.open&&<React.Suspense fallback={<div role="status" className="toast">Opening account…</div>}><AccountPanel cloud={cloud} save={save} onExportDevice={exportSave}/></React.Suspense>}
  {importNotice&&<div role={importNotice.ok?"status":"alert"} className={"save-import-notice "+(importNotice.ok?"success":"failure")}>
    <strong>{importNotice.ok?"SAVE IMPORT COMPLETE":"SAVE IMPORT NOT COMPLETED"}</strong>
    <span>{importNotice.text}</span>
    <button aria-label="Dismiss import notice" onClick={()=>setImportNotice(null)}>✕</button>
  </div>}
  {message&&<div role="status" className="toast">{message}</div>}
 </div>;
}
