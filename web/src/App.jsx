import "./browserVisit.js";
import {flushSync} from 'react-dom';
import ActivityBoundary from "./ActivityBoundary.jsx";
import Portrait from "./CreaturePortrait.jsx";
import {observeJourney} from "./journeyState.js";
import React,{lazy,useCallback,useEffect,useRef,useState} from "react";
import {Swords,Map,Users,Pickaxe,Flame,Trophy,Menu,X,Shield,Zap,Heart,Coins,Gift,ChevronRight,ChevronLeft,Lock,CheckCircle2,Search,Download,Upload,Play,Pause,RotateCcw,Crown,Star,ArrowUpCircle,Leaf,Dna,Castle} from "lucide-react";
import {species,art,biomes,encounters,EXPEDITION_TIERS,STAGES_PER_TIER,STAGES_PER_BIOME,campaignPosition,expeditionAscension,money,newSave,idleYield,speciesForDino} from "./game.js";
import {settleStamina,staminaNextIn,DAILY_MISSIONS,dailyForNow,STAMINA_REGEN_MS,SWEEP_COUNTS} from "./progressionState.js";
import {expeditionCacheForTier,expeditionCacheProgress} from "./expeditionRewards.js";
import {brewReadyIn,REST_AMOUNT,BREW_AMOUNT,BREW_HERBS,BREW_BONES} from './staminaRecovery.js';
import {dnaAmount,HYBRID_SPECIES} from "./genetics.js";
import {mutationBonus,combatPower} from "./endgame.js";
import {EncounterSetLoot} from "./EncounterSetLoot.jsx";
import {growthBonuses,growthPercent,isPrimeActive,growthCost,MAX_GROWTH,PRIME_GROWTH,nextGrowthReward,effectiveGrowthStats} from './growth.js';
import {talentBonuses,talentRegen,titanPowerBonus} from "./legacySystems.js";
import {useCloudAccount} from "./cloudAccounts.js";
import {synchronousDemoApi} from "./demo/demoGate.js";

import {OutpostSidebar,OutpostHeader} from "./OutpostUI.jsx";
import {bossDifficultyFor} from "./encounterMilestones.js";
import "./expeditionTiers.css";
import {loadDeviceSave,safeLocalStorage} from "./deviceSaveRecovery.js";

const CommunityPage=lazy(()=>import("./CommunityPage.jsx"));
const AncientRiftPage=lazy(()=>import("./AncientRiftPage.jsx"));
const ExpeditionProfile=lazy(()=>import("./ExpeditionProfile.jsx"));
const OutpostOverview=lazy(()=>import("./OutpostOverview.jsx"));
const WorldExpeditionPage=lazy(()=>import("./WorldExpeditionPage.jsx"));
const BattlePresentation=lazy(()=>import("./BattlePresentation.jsx"));
const DeviceSaveRecoveryNotice=lazy(()=>import("./DeviceSaveRecoveryNotice.jsx"));
const AccountPanel=lazy(()=>import("./AccountPanel.jsx"));
const EventAdminPage=lazy(()=>import("./EventAdminPage.jsx"));
const TrainingGroundsPage=lazy(()=>import("./TrainingGroundsPage.jsx"));
const ExpeditionJournal=lazy(()=>import("./ExpeditionJournal.jsx"));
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
const LegacySavePage=lazy(()=>import("./LegacySavePage.jsx"));
const OperationsPage=lazy(()=>import("./OperationsPage.jsx"));
const DeviceRecoveryCopies=lazy(()=>import("./DeviceRecoveryCopies.jsx"));
const PrimeForgePage=lazy(()=>import("./PrimeForgePage.jsx"));
const demoBuild=import.meta.env.VITE_PB_DEMO==="1";
const DemoMode=demoBuild?lazy(()=>import("./demo/DemoMode.jsx")):null;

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
 const [tab,setTab]=useState(()=>/^#community-profile=[A-Za-z0-9_-]{24}$/.test(window.location.hash)?"community":"overview");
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
 const navigationOpen=menuOpen&&!cloud.open&&!combat;
 useEffect(()=>{if(cloud.open||combat)setMenuOpen(false);},[cloud.open,!!combat]);
 const [battlePreparing,setBattlePreparing]=useState(false);
 const battleStartLock=useRef(false);
 const talentBattleRef=useRef(false),currentCombatRef=useRef(combat);
 useEffect(()=>{talentBattleRef.current=!!combat||battlePreparing;currentCombatRef.current=combat;},[combat,battlePreparing]);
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
 const packPower=combatPower(party,save.idle,save.inventory,save.titans,save)*expeditionAscension(save.stage);
 const owned=save.dinos.filter(d=>d.owned).length;
 const current=encounters[Math.max(0,Math.min(encounters.length-1,stage-1))];
 const currentBossDifficulty=bossDifficultyFor(current);

 const stamina=settleStamina(save.stamina,tick);
 const staminaNext=staminaNextIn(save.stamina,tick);
 const daily=dailyForNow(save.daily,tick);
 const readyDaily=DAILY_MISSIONS.filter(m=>!daily.claimed.includes(m.id)&&(daily[m.key]||0)>=m.target).length;
 const [resourceView,setResourceView]=useState("bones"),[hybridView,setHybridView]=useState(null),[growthView,setGrowthView]=useState(null);
 const [campView,setCampView]=useState("skills");
 const [journalView,setJournalView]=useState("overview"),[journalFilters,setJournalFilters]=useState({}),[journalTarget,setJournalTarget]=useState(null);
 function changeTab(key){if(key.startsWith("growth:")){const id=key.slice(7);setGrowthView(save.dinos.some(d=>d.owned&&d.id===id)?id:null);key="growth";}else if(key==="growth")setGrowthView(null);if(key.startsWith("genetics:")){const id=key.slice(9);setHybridView(HYBRID_SPECIES.some(h=>h.id===id)?id:null);key="genetics";}else if(key==="genetics")setHybridView(null);const missionBoard=key==="roster:missions";if(missionBoard)key="roster";if(key.startsWith("resources:")){setResourceView(key.slice(10));key="resources";}if(key==="milestones"){setJournalView("milestones");key="journal";}setJournalTarget(missionBoard?{focus:"missions"}:null);setCampView(key==="facilities"?"facilities":"skills");setTab(key==="facilities"?"camp":key);setMenuOpen(false);window.scrollTo({top:0,behavior:"instant"});}
 async function openJournalRecord(target){try{const api=await import("./expeditionJournal.js"),destination=api.resolveJournalDestination(dungeonSaveRef.current,target);if(!destination){showMessage("This record changed. Review the current Journal before continuing.");return;}changeTab(destination.tab);setJournalTarget(destination);if(destination.stage)chooseStage(destination.stage);if(destination.tab==="camp"&&destination.view)setCampView(destination.view);}catch(error){showMessage(error.message||"Unable to open this Journal record. Please try again.");}}
 function openMapActivity(biomeId,view,target){changeTab("operations");setJournalTarget({biomeId,view,...target});}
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
 function commitCheckedAction(apply){let result;flushSync(()=>setSave(previous=>{result=apply(previous);return result.ok?result.save:previous;}));return result;}
 async function assignSanctuaryHabitat(id,habitat){try{const {assignHabitat}=await import("./sanctuaryHabitats.js");if(currentCombatRef.current||battleStartLock.current)return {ok:false,reason:"Close the battle before changing habitats."};return commitCheckedAction(save=>assignHabitat(save,id,habitat));}catch{return {ok:false,reason:"Unable to load habitat controls. Nothing changed."};}}
 async function manageProgression(planned){
  try{const {applyProgressionAction}=await import('./progressionPerks.js');return commitCheckedAction(current=>applyProgressionAction(current,planned,{battleActive:!!currentCombatRef.current,battlePreparing:battleStartLock.current}));}
  catch{return {ok:false,reason:'Unable to update progression. No progress changed.'};}
 }
 async function manageRift({type,value,token}){
  if(!["begin","route","perk","bank"].includes(type))return {ok:false,reason:"Unknown Rift action."};
  const api=await import("./ancientRift.js");
  if(currentCombatRef.current||battleStartLock.current)return {ok:false,reason:"Finish the current battle before managing the Rift."};
  const now=Date.now(),seed=globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  return commitCheckedAction(save=>type==="begin"?api.beginRift(save,now,seed):type==="route"?api.enterRiftRoute(save,value,token):type==="perk"?api.chooseRiftPerk(save,value,token):api.bankRift(save,token));
 }
 async function applyPackShare(code,token){const {applySharedFormation}=await import("./packShare.js");if(currentCombatRef.current||battleStartLock.current)return {ok:false,reason:"Finish the current battle before changing formation."};return commitCheckedAction(save=>applySharedFormation(save,code,token));}
 async function applySeasonTitle(planned){const {applySeasonTitle:apply}=await import("./seasonTitleActions.js");if(currentCombatRef.current||battleStartLock.current)return {ok:false,reason:"Finish the current battle before changing your season title."};return commitCheckedAction(save=>apply(save,planned));}
 async function breedParents(planned){
  const {requestReviewedBreeding}=await import("./breedingController.js");
  return requestReviewedBreeding({planned,catalog:species,readSave:()=>dungeonSaveRef.current,readContext:()=>({battleActive:!!currentCombatRef.current,battlePreparing:battleStartLock.current}),showMessage,commit:commitCheckedAction});
 }
 async function manageBreedingPair(action){const api=await import('./breedingPairs.js');return api.breedingPairAction({action,readSave:()=>dungeonSaveRef.current,commit:commitCheckedAction});}
 async function manageHatcheryAction(action){
  const {requestHatcheryAction}=await import('./hatcheryController.js');
  return requestHatcheryAction({action,catalog:species,readSave:()=>dungeonSaveRef.current,commit:commitCheckedAction,showMessage});
 }
 async function updateCompanionRecord(action){
  const api=await import("./companionRecordActions.js");
  return api.companionRecordAction({action,readSave:()=>dungeonSaveRef.current,readContext:()=>({battleActive:!!currentCombatRef.current,battlePreparing:battleStartLock.current}),setSave});
 }
 function openCompanionFamily(id){if(!dungeonSaveRef.current.dinos.some(d=>d.id===id&&d.owned))return;changeTab("hatchery");setJournalTarget({lineageId:id});}
 async function manageTrophyDisplay(ids,expected){
  try{const api=await import("./trophyHall.js");return api.trophyDisplayAction({ids,expected,readSave:()=>dungeonSaveRef.current,setSave});}
  catch{return {ok:false,reason:"Unable to load the Trophy Hall. Please try again."};}
 }
 async function manageEquipmentBuild(planned){
  try{const api=await import("./equipmentBuilds.js");return api.equipmentBuildAction({planned,readSave:()=>dungeonSaveRef.current,readContext:()=>({battleActive:talentBattleRef.current||battleStartLock.current}),setSave});}
  catch{return {ok:false,reason:"Unable to load equipment loadouts. Please try again."};}
 }
 async function manageTalentBuild(action){
  try{const api=await import("./talentBuilds.js");return api.talentBuildAction({action,readSave:()=>dungeonSaveRef.current,readContext:()=>({battleActive:talentBattleRef.current||battleStartLock.current}),setSave});}
  catch{return {ok:false,reason:"Unable to load talent builds. Please try again."};}
 }
 function openCompanionTalents(id){if(!dungeonSaveRef.current.dinos.some(d=>d.id===id&&d.owned))return;changeTab("talents");setJournalTarget({talentId:id});}
 async function favoriteBreeder(id){try{const api=await import("./companionShortlist.js");return api.favouriteCompanionAction({id,readSave:()=>dungeonSaveRef.current,setSave,showMessage}).ok;}catch{showMessage("Unable to change this favourite.");return false;}}
 function deployHatchling(id){
  if(save.active.includes(id))return;
  toggle(id);
 }
 async function manageMission(action){
  const {requestMissionAction}=await import("./missionController.js").catch(()=>({}));
  if(!requestMissionAction){showMessage("Unable to load Sanctuary Missions.");return false;}
  return requestMissionAction({action:{...action,species},readSave:()=>dungeonSaveRef.current,readContext:()=>({battleActive:!!currentCombatRef.current,battlePreparing:battleStartLock.current}),setSave,showMessage});}

 async function runGrowthAction(kind,...args){
  try{const {applyGrowthAction}=await import("./growthController.js");return applyGrowthAction({kind,args,readSave:()=>dungeonSaveRef.current,setSave,showMessage,formatMoney:money});}
  catch{showMessage("Unable to load growth actions. Please try again.");return false;}
 }
 function train(id){return runGrowthAction("train",id);}
 function grow(dinoIds,steps=1,silent=false){return runGrowthAction("grow",dinoIds,steps,silent);}
 async function growPrime(id,steps=1){
  const {trainPrimeGrowth}=await import("./primeGrowth.js"),now=Date.now();
  const before=trainPrimeGrowth(save,id,steps,now);
  if(!before.ok){showMessage(before.reason);return false;}
  setSave(previous=>{const next=trainPrimeGrowth(previous,id,steps,now);return next.ok?next.save:previous;});
  showMessage("Prime Growth reached "+before.totalTo+"% total growth · "+money(before.cost)+" Bones.");
  return true;
 }
 async function recruit(id){
  try{
   const {requestRecruitment}=await import('./recruitment.js');
   return requestRecruitment({id,commit:commitCheckedAction,showMessage,openLab:()=>changeTab('genetics:'+id)});
  }catch{showMessage('Recruitment tools could not load. Please try again.');return false;}
 }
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

 function awaken(id){return runGrowthAction("awaken",id);}
 async function choosePrimeMastery(id){
  const api=await import("./primeTrials.js"),now=Date.now(),result=api.selectPrimeMastery(save,id,now);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const latest=api.selectPrimeMastery(previous,id,now);return latest.ok?latest.save:previous;});
  showMessage(id?"Prime Mastery equipped for Prime Trials.":"Prime Mastery unequipped.");
 }
 async function sweepStage(runs){
  if(import.meta.env.VITE_PB_DEMO==="1"){const gate=synchronousDemoApi();if(gate.campaignBlocked(current?.global)){showMessage(gate.campaignReason);return false;}}
  try{
   const api=await import("./sweepQueue.js"),now=Date.now();
   if(currentCombatRef.current||battleStartLock.current)return false;
   const batches=api.prepareSweepQueue(current,Array.isArray(runs)?runs:[runs],now);
   const result=api.settleSweepQueue(dungeonSaveRef.current,current,batches,now);
   if(!result.ok){showMessage(result.reason);return false;}
   setSave(previous=>{
    const applied=api.settleSweepQueue(previous,current,batches,now);
    return applied.ok?applied.save:previous;
   });
   showMessage(result.runs+"x cleared. +"+money(result.bones)+" Bones");
   return true;
  }catch{showMessage("Could not run sweeps. Please try again.");return false;}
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
 async function upgradeSetDuplicate(target,donor,level){
  const gear=await loadActionModule("equipment");if(!gear)return;
  if(currentCombatRef.current||battleStartLock.current)return showMessage("Close the battle before upgrading gear.");
  const result=commitCheckedAction(current=>gear.duplicateSetUpgrade(current,target,donor,level));
  showMessage(result.ok?"Set piece upgraded using its spare.":result.reason);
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
 async function runRewardAction(name,...args){
  try{const api=await import('./rewardActions.js');return api[name]({save:dungeonSaveRef.current,setSave,showMessage},...args);}
  catch(error){showMessage(error.message||'Unable to open reward actions. Please try again.');}
 }
 function investTalent(dinoId,branchId){return runRewardAction("investTalent",dinoId,branchId);}
 function claimBiomeMastery(biomeId,threshold){return runRewardAction("claimBiomeMastery",biomeId,threshold);}
 function claimJourneyRewards(selection){return runRewardAction("claimJourneyRewards",selection);}
 function trackJourney(id){return runRewardAction("trackJourney",id);}
 function claimDailyLogin(){return runRewardAction("claimDailyLogin");}
 function claimContract(id,week){return runRewardAction("claimContract",id,week);}
 function claimContracts(week){return runRewardAction("claimContracts",week);}
 function claimMission(id){return runRewardAction("claimMission",id);}
 function claimReadyDaily(){return runRewardAction("claimReadyDaily");}
 async function runGeneticAction(name,...args){
  try{const api=await import('./geneticActions.js');return api[name]({save:dungeonSaveRef.current,setSave,showMessage},...args);}
  catch(error){showMessage(error.message||'Unable to open genetics actions. Please try again.');}
 }
 function claimPastDNA(){return runGeneticAction("claimPastDNA");}
 function evolveHybrid(id){return runGeneticAction("evolveHybrid",id);}
 async function recoverEnergy(kind){
  const {takeCampRest,brewStamina}=await import('./staminaRecoveryActions.js');const save=dungeonSaveRef.current;
  if(kind==="brew"&&save.workshop?.tonics>0){drinkStoredTonic();return;}
  const operation=kind==="rest"?takeCampRest:brewStamina;
  const result=operation(save,Date.now());
  if(!result.ok){showMessage(result.reason);return;}
  setSave(prev=>{const next=operation(prev,Date.now());return next.ok?next.save:prev;});
  showMessage("+"+result.gained+" stamina recovered!");
 }
 function claimTierReward(tierId){return runRewardAction("claimTierReward",tierId);}
 function claimReadyTierRewards(){return runRewardAction("claimReadyTierRewards");}
 function applyTrait(dinoId,traitId){return runGeneticAction("applyTrait",dinoId,traitId);}
 async function manageAscent(action){
  const {requestAscentAction}=await import('./primeAscentController.js');
  return requestAscentAction({action,readSave:()=>dungeonSaveRef.current,readContext:()=>({battleActive:Boolean(currentCombatRef.current)||battleStartLock.current}),commit:(expected,state)=>{
   let committed=false;flushSync(()=>setSave(previous=>{if(JSON.stringify(previous)!==expected)return previous;committed=true;return {...previous,primeAscent:state};}));return committed;
  }});
 }
 async function manageAncient(action){if(action.type==="craft"){changeTab("camp");setCampView("crafting:"+action.recipeId);return;}try{const api=await import("./ancientHuntController.js");await api.ancientAction({action,readSave:()=>dungeonSaveRef.current,combat,battleStartLock,setBattlePreparing,setSave,setCombat,setPaused,loadCombatEngine,showMessage});}catch(error){showMessage(error.message);}}
 async function enterChallenge(dungeonId){
  if(combat||battlePreparing||battleStartLock.current){showMessage("Close the current battle before entering a dungeon.");return;}
  try{const api=await loadDungeonController();return api.enterDungeonExpedition(dungeonSaveRef.current,dungeonId,setSave,showMessage);}catch(error){showMessage(error.message||"Unable to enter dungeon.");}
 }
 async function startDungeonEncounter(id){try{const api=await loadDungeonController();await api.startDungeonEncounter({id,save,readSave:()=>dungeonSaveRef.current,combat,battleStartLock,setBattlePreparing,setSave,setCombat,setPaused,loadCombatEngine,showMessage});}catch(error){showMessage(error.message||"Unable to start dungeon floor.");}}
 async function collectDungeonExpedition(id){try{const api=await loadDungeonController();api.collectDungeonExpedition(dungeonSaveRef.current,id,setSave,showMessage);}catch(error){showMessage(error.message||"Unable to collect dungeon cargo.");}}
 async function dispatchFieldOperation(review){try{const api=await loadOperationsController();if(currentCombatRef.current||battleStartLock.current){showMessage("Finish the current battle before dispatching.");return;}await api.dispatchFieldOperation(dungeonSaveRef.current,review,setSave,showMessage);}catch(error){showMessage(error.message||"Could not prepare this operation.");}}
 async function startOperationEncounter(id){try{const api=await loadOperationsController();await api.startOperationEncounter({id,save:dungeonSaveRef.current,readSave:()=>dungeonSaveRef.current,combat:currentCombatRef.current,readCombat:()=>currentCombatRef.current,battleStartLock,setBattlePreparing,setSave,setCombat,setPaused,loadCombatEngine,showMessage});}catch(error){showMessage(error.message||"Unable to start operation encounter");}}
 async function extractFieldOperation(id){try{const api=await loadOperationsController();if(currentCombatRef.current||battleStartLock.current){showMessage("Finish the current battle before extracting.");return;}api.extractFieldOperation(dungeonSaveRef.current,id,setSave,showMessage);}catch(error){showMessage(error.message||"Could not extract operation cargo.");}}
 async function researchRegionalOutlook(review){try{const api=await loadOperationsController();if(currentCombatRef.current||battleStartLock.current){showMessage("Finish the current battle before researching.");return;}api.researchRegionalOutlook(dungeonSaveRef.current,review,setSave,showMessage);}catch(error){showMessage(error.message||"Could not research this region.");}}
 async function investResearch(id){try{const api=await loadOperationsController();api.investResearch(save,id,setSave,showMessage);}catch(error){showMessage(error.message||"Could not complete research.");}}
 async function manageOfflineJourney(action){
  if(import.meta.env.VITE_PB_DEMO==="1"){const gate=synchronousDemoApi();if(gate.offlineBlocked(action)){showMessage(gate.offlineReason);return {ok:false,reason:gate.offlineReason};}}
  try{const api=await import('./offlineJourney.js');return api.requestOfflineJourney({action,readContext:()=>({battleActive:!!currentCombatRef.current,battlePreparing:battleStartLock.current}),commit:commitCheckedAction,showMessage});}
  catch(error){showMessage(error.message||"Unable to manage Offline Journey.");}
 }
 async function startDifficultyBattle(planned){
  try{const api=await import('./difficultyLadder.js');return await api.launchDifficultyBattle({planned,readSave:()=>dungeonSaveRef.current,readCombat:()=>currentCombatRef.current,lock:battleStartLock,setBattlePreparing,loadCombatEngine,setCombat,setPaused,showMessage});}
  catch(error){showMessage(error.message||'Unable to prepare Difficulty Ladder combat.');return {ok:false,reason:'Unable to prepare Difficulty Ladder combat.'};}
 }
 async function startBattle(index,autoFromVictory=false){
  if(import.meta.env.VITE_PB_DEMO==="1"){const gate=synchronousDemoApi();if(gate.campaignBlocked(index)){showMessage(gate.campaignReason);return false;}}
  try{const api=await import('./campaignBattleController.js');return await api.launchCampaignBattle({index,autoFromVictory,battleStartLock,readSave:()=>dungeonSaveRef.current,readCombat:()=>currentCombatRef.current,setBattlePreparing,loadActionModule,loadCombatEngine,setCombat,setPaused,showMessage});}
  catch(error){showMessage(error.message||"Unable to prepare campaign combat.");return false;}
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
  try{const api=await import("./primeFrontier.js");await api.launchPrimeFrontierHunt({id,save,encounters,party,lock:battleStartLock,setBattlePreparing,setSave,setCombat,setPaused,loadCombatEngine,showMessage});}
  catch(error){showMessage(error.message||"Unable to start Prime Frontier Hunt");}
 }
 useEffect(()=>{
  if(!combat||combat.ended||paused)return;
  const timer=setTimeout(async()=>{
   const e=combat.ladderEncounter||combat.ancientEncounter||combat.primeTrialEncounter||combat.primeFrontierEncounter||combat.dungeonEncounter||combat.operationEncounter||encounters[combat.index-1];
   const progressed=combatEngineModule.advanceBattle(combat,e);
   if(combat.ladder&&(progressed.ended||progressed.turn>=120)){
    const api=await import('./difficultyLadder.js');api.finishDifficultyBattle({combat,progressed,readCombat:()=>currentCombatRef.current,commit:commitCheckedAction,setCombat,showMessage});return;
   }
   const won=progressed.ended&&progressed.victory,lost=progressed.ended&&!progressed.victory;
   if(combat.ancientRunId&&progressed.ended){const api=await import("./ancientHuntController.js");api.finishAncientBattle(save,combat,progressed,setSave,setCombat,showMessage);return;}
   if(combat.dungeonRunId&&progressed.ended){
    const api=await loadDungeonController();api.finishDungeonBattle(save,combat,progressed,setSave,setCombat,showMessage);return;
   }
   if(combat.operationId&&progressed.ended){
    const api=await loadOperationsController();api.finishOperationBattle(save,combat,progressed,won,setSave,setCombat,showMessage);return;
   }
   if(won&&combat.primeTrialId){
    const api=await import("./primeTrials.js"),completedAt=Date.now(),result=api.completePrimeTrial(save,combat.primeTrialId,completedAt,progressed.units.map(u=>u.id));
    if(!result.ok){showMessage(result.reason);setCombat({...progressed,autoNext:null});return;}
    setSave(previous=>{const latest=api.completePrimeTrial(previous,combat.primeTrialId,completedAt,progressed.units.map(u=>u.id));return latest.ok?latest.save:previous;});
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
    const api=await import('./campaignBattleOutcome.js');
    api.finishCampaignBattle({save,e,combat,progressed,packPower,gear:actionModules.current.equipment,engine:combatEngineModule,setSave,setCombat,showMessage,readCombat:()=>currentCombatRef.current});
   }else{setCombat(progressed);}
  },speed===4?240:speed===2?450:940);
  return()=>clearTimeout(timer);
 },[combat,paused,speed,packPower,save.autoAdvance,save.autoMode,save.guardianStop,save.tierStop,save.staminaStop,save.storageStop,save.healthStop,save.journeyStopStage,save.journeyPowerMargin,save.journeyRunLimit,save.journeyStoragePercent,save.facilities,save.stamina,save.stage,save.inventory,save.titans]);
 useEffect(()=>{
  if(!combat?.ended||!combat.victory||!combat.autoNext)return;
  const timer=setTimeout(async()=>{
   const next=combat.autoNext;
   if(await startBattle(next,combat))chooseStage(next);
   else setCombat(previous=>previous===combat?{...previous,autoNext:null}:previous);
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
 function loadGathering(){return import("./gatheringActions.js").catch(()=>{showMessage("Gathering tools could not load.");return {};});}
 async function claimIdle(){const {collectGathering,creditGatheringContracts}=await loadGathering();if(!collectGathering)return;const now=Date.now();applyCampOperation(s=>creditGatheringContracts(s,collectGathering(s,now),now),r=>"Collected "+r.preview.cycles+" cycles · +"+r.preview.xp+" skill XP.");}
 async function chooseActivity(id){const {selectGatheringActivity,creditGatheringContracts}=await loadGathering();if(!selectGatheringActivity)return;const now=Date.now();applyCampOperation(s=>creditGatheringContracts(s,selectGatheringActivity(s,id,now),now),()=>"Gathering assigned. Earned supplies and partial progress kept.");}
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
  applyCampOperation(s=>{const result=crafting.collectCrafting(s,id,now);return result.ok?{...result,save:crafting.creditWeekly(result.save,{type:"craft",count:result.quantity,completedAt:result.completedAt},now)}:result;},r=>"Collected "+r.quantity+" × "+r.recipe.name+" · +"+r.xp+" Crafting XP.");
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
  <OutpostSidebar tab={tab} save={save} now={tick} open={navigationOpen} onOpen={()=>setMenuOpen(true)} onClose={closeMenu} onNavigate={changeTab}/>
  <main className="main" id="outpost-content" tabIndex={-1} inert={navigationOpen}>
  <OutpostHeader tab={tab} save={save} now={tick} cloud={cloud} open={navigationOpen} onMenu={()=>setMenuOpen(v=>!v)} onNavigate={changeTab} onExport={exportSave}/>
    {import.meta.env.VITE_PB_DEMO==="1"&&DemoMode&&<React.Suspense fallback={null}><DemoMode save={save} onBegin={()=>{chooseStage(Math.min(encounters.length,save.stage));changeTab("world");}}/></React.Suspense>}
    {deviceSaveRecovery&&<React.Suspense fallback={<div className="device-save-recovery" role="alert">Protecting saved progress…</div>}><DeviceSaveRecoveryNotice recovery={deviceSaveRecovery} onDownload={exportUnreadableSave} onContinue={()=>setDeviceSaveRecovery(null)}/></React.Suspense>}

   <ActivityBoundary key={tab} label={tab==="events"?"Event controls":tab==="training"?"Training Grounds":tab==="roster"?"Sanctuary":tab==="equipment"?"Armoury":tab==="camp"?"Homestead":tab==="journal"?"Expedition Journal":tab==="contracts"?"Field Contracts":tab==="operations"?"Expedition Operations":tab} onHome={()=>changeTab("overview")} onExport={exportSave}>
   {tab==="rift"&&<AncientRiftPage save={save} now={tick} blocked={Boolean(combat)||battlePreparing} onAction={manageRift}/>}
   {tab==="community"&&<CommunityPage cloud={cloud}/> }
   {tab==="events"&&<EventAdminPage cloud={cloud} onBack={()=>changeTab("overview")}/>}
   {tab==="profile"&&<ExpeditionProfile save={save} blocked={Boolean(combat)||battlePreparing} onApplyFormation={applyPackShare} onApplyTitle={applySeasonTitle}/> }
   {tab==="overview"&&<OutpostOverview save={save} now={tick} cloud={cloud} party={party} packPower={packPower} onNavigate={changeTab} onContinue={()=>{chooseStage(Math.min(encounters.length,save.stage));changeTab("world");}} onCollect={claimIdle} onRecover={recoverEnergy} onClaimMission={claimMission} onClaimLogin={claimDailyLogin}/>}
   {tab==="resources"&&<ResourceGuidePage save={save} now={tick} selectedId={resourceView} onSelect={setResourceView} onNavigate={changeTab}/>}
   {tab==="operations"&&<React.Suspense fallback={<div role="status" className="toast">Opening expedition operations…</div>}><OperationsPage onDiscovery={apply=>commitCheckedAction(previous=>currentCombatRef.current||battleStartLock.current?{ok:false,reason:"Close the current battle first."}:apply(previous))} now={tick} initialBiomeId={journalTarget?.biomeId} initialTab={journalTarget?.view} initialOperationType={journalTarget?.operationType} initialSpeciesId={journalTarget?.speciesId} initialHuntId={journalTarget?.huntId} initialBranchId={journalTarget?.branchId} onAncientAction={manageAncient} save={save} onDispatch={dispatchFieldOperation} onStartNode={startOperationEncounter} onExtract={extractFieldOperation} onResearch={investResearch} onRegionalResearch={researchRegionalOutlook} onRecover={operations=>setSave(previous=>previous.operations?.active?.nodeStarted?{...previous,operations}:previous)} battleActive={Boolean(combat)||battlePreparing}/></React.Suspense>}
   {typeof window!=="undefined"&&window.location.pathname.startsWith("/primalbound")&&save.stage<=1&&!migrationHidden&&<div className="migration-banner">
    <div><strong>Played Primalbound on the old Render website?</strong><p>Progress is stored per website address. Export your save from the old site, then import it here under Legacy. Your progress has not automatically transferred.</p>
    <div className="migration-actions"><a href="https://primalbound-web-preview.onrender.com/" target="_blank" rel="noopener noreferrer">OPEN OLD GAME ↗</a><button onClick={()=>changeTab("legacy")}>GO TO SAVE IMPORT</button></div></div>
    <button aria-label="Dismiss save migration reminder" className="migration-dismiss" onClick={()=>{setMigrationHidden(true);localStorage.setItem("primalbound-migration-hint-dismissed","yes");}}>✕</button>
   </div>}
   {tab==="world"&&<WorldExpeditionPage onDifficultyBattle={startDifficultyBattle} onOfflineJourney={manageOfflineJourney} battleActive={Boolean(combat)} battlePreparing={battlePreparing} biome={biome} changeBiome={changeBiome} changeTier={changeTier} claimReadyTierRewards={claimReadyTierRewards} claimTierReward={claimTierReward} current={current} currentBossDifficulty={currentBossDifficulty} expeditionTierIndex={expeditionTierIndex} group={group} openMapActivity={openMapActivity} openTraining={openTraining} packPower={packPower} readyTierCacheCount={readyTierCacheCount} recoverEnergy={recoverEnergy} save={save} setGroup={setGroup} setSave={setSave} setStage={setStage} stage={stage} stamina={stamina} staminaNext={staminaNext} startBattle={startBattle} sweepStage={sweepStage} tick={tick} tierCache={tierCache} tierCacheClaimed={tierCacheClaimed} tierCacheProgress={tierCacheProgress} tierCacheReady={tierCacheReady}/>}
   {tab==="growth"&&<GrowthPage key={growthView||"growth"} initialId={growthView} save={save} onTrain={train} onGrow={grow} onPrime={awaken} onPrimeGrow={growPrime}/>}
   {tab==="hatchery"&&<HatcheryPage onProjectSave={commitCheckedAction} initialLineageId={journalTarget?.lineageId} save={save} onBreed={breedParents} onPairAction={manageBreedingPair} onHatch={manageHatcheryAction} onActivate={deployHatchling} onRename={manageHatcheryAction} onFavorite={favoriteBreeder} battleActive={Boolean(combat)||battlePreparing} now={tick}/>}
   {tab==="talents"&&<TalentPage initialId={journalTarget?.talentId} save={save} onTalent={investTalent} onBuildAction={manageTalentBuild} battleActive={Boolean(combat)||battlePreparing}/>}
   {tab==="hunts"&&<HuntsPage save={save} stamina={stamina} packPower={packPower} onSave={setSave} onMessage={showMessage} onClaim={claimBiomeMastery}/>}
   {tab==="codex"&&<CreatureCodex initialSearch={journalTarget?.search} save={save} onNavigate={changeTab} onOpenRecord={openJournalRecord}/>}
   {tab==="roster"&&<SanctuaryPage onTrainingProject={commitCheckedAction} onProjectPractice={()=>{openTraining(null);setJournalTarget({practicePack:'project'});}} onHabitatAssign={assignSanctuaryHabitat} initialWorkspace={journalTarget?.focus==="missions"?"missions":undefined} onTalents={openCompanionTalents} initialProfileId={journalTarget?.profileId} onCompanionAction={updateCompanionRecord} onFamily={openCompanionFamily} onFavorite={favoriteBreeder} save={save} packPower={packPower} onTrain={train} onToggle={toggle} onRecruit={recruit} onPresetAction={managePreset} battleActive={Boolean(combat)} now={tick} onMissionAction={manageMission}/>}
   {tab==="training"&&<TrainingGroundsPage initialPackId={journalTarget?.practicePack} save={save} initialStage={trainingStage} initialTrialId={trainingTrialId} initialDungeonId={trainingDungeonId} onInspect={n=>{chooseStage(n);changeTab("world");}} onNavigate={changeTab}/>}
   {tab==="journal"&&<ExpeditionJournal onProgression={manageProgression} battleActive={!!combat||battlePreparing} onTrophyDisplay={manageTrophyDisplay} save={save} now={tick} onClaim={claimJourneyRewards} onPin={trackJourney} onNavigate={changeTab} view={journalView} onView={setJournalView} filters={journalFilters} onFilters={setJournalFilters} onOpenRecord={openJournalRecord}/>}
   {tab==="contracts"&&<FieldContractsPage save={save} now={tick} onClaim={claimContract} onClaimAll={claimContracts} onNavigate={changeTab} onSurvey={n=>{chooseStage(n);changeTab("world");}}/>}
   {tab==="camp"&&<CampPage save={save} now={tick} view={campView} onView={setCampView} onBuild={buildFacility} onSelect={chooseActivity} onCollect={claimIdle} onCollectAway={manageOfflineJourney} onQueue={queueCraft} onGoal={trackCraft} onClaim={claimCraft} onCancel={cancelCraft} onTonic={drinkStoredTonic}/>}
   {tab==="equipment"&&<EquipmentPage onForgeCommit={commitCheckedAction} onForgeContext={()=>({battleActive:!!currentCombatRef.current||battleStartLock.current})} onDuplicateUpgrade={upgradeSetDuplicate} onBuildAction={manageEquipmentBuild} battleActive={!!combat||battlePreparing} onOpenWorkshop={()=>{changeTab("camp");setCampView("crafting:razor-claws");}} save={save} onEquip={equipToDino} onAutoEquip={autoEquip} onUnequip={removeFromDino} onUpgrade={upgradeItem} onSalvage={salvageItem} onSetLock={lockItem} onNavigate={changeTab} onFindBoss={n=>{chooseStage(n);changeTab("world");}}/>}
    {tab==="mutations"&&<MutationsPage save={save} onMutate={applyTrait}/>}
    {tab==="genetics"&&<GeneticLab key={hybridView||"default"} initialHybridId={hybridView} save={save} onRecover={claimPastDNA} onForge={evolveHybrid} modalBlocked={Boolean(cloud.open||combat)}/>}
    {tab==="dungeons"&&<DungeonsPage onPractice={openDungeonPractice} save={save} stamina={stamina} packPower={packPower} onEnter={enterChallenge} onStartFloor={startDungeonEncounter} onCollect={collectDungeonExpedition} battleActive={Boolean(combat)||battlePreparing}/>}
    {tab==="forge"&&<PrimeForgePage onAscentAction={manageAscent} onNavigate={changeTab} save={save} stamina={stamina} now={tick} onAwaken={awaken} onStart={startPrimeTrial} onStartFrontier={startPrimeFrontierHunt} onPractice={openPrimeTrialPractice} onSelectMastery={choosePrimeMastery} battleActive={Boolean(combat)||battlePreparing}/>}
   {tab==="legacy"&&<LegacySavePage recoveryCopies={<React.Suspense fallback={<p role="status">Opening recovery copies…</p>}><DeviceRecoveryCopies showEmpty saveKey={SAVE_KEY} currentSave={save} cloud={cloud}/></React.Suspense>} save={save} items={items} daily={daily} readyDaily={readyDaily} claimReadyDaily={claimReadyDaily} claimMission={claimMission} downloadRecoveryCopy={downloadRecoveryCopy} exportSave={exportSave} fileRef={fileRef} importSave={importSave} onReset={()=>{if(confirm("Permanently reset progress on this browser?")){setSave(newSave());chooseStage(1);setCombat(null);}}}/>}
   </ActivityBoundary>
  </main>
   {combat&&<React.Suspense fallback={<div role="status" className="toast">Preparing battle…</div>}><BattlePresentation combat={combat} encounter={combat.ladderEncounter||combat.ancientEncounter||combat.primeTrialEncounter||combat.primeFrontierEncounter||combat.dungeonEncounter||combat.operationEncounter||encounters[combat.index-1]} party={combat.ladderParty||combat.ancientParty||combat.dungeonParty||combat.operationParty||party} paused={paused} speed={speed} onSpeed={()=>setSpeed(v=>v===1?2:v===2?4:1)} onPause={()=>setPaused(v=>!v)} onClose={()=>combat.ended?setCombat(null):showMessage("Finish the fight first")} onContinue={()=>{if(combat.ancientRunId)changeTab("operations");if(combat.victory&&!combat.ladder&&!combat.primeTrialId&&!combat.primeFrontierId&&!combat.operationId&&!combat.dungeonRunId&&!combat.ancientRunId)chooseStage(Math.min(encounters.length,combat.index+1));setCombat(null);}} onStopAuto={()=>setCombat(x=>({...x,autoNext:null}))}/></React.Suspense>}
  {cloud.open&&<React.Suspense fallback={<div role="status" className="toast">Opening account…</div>}><AccountPanel cloud={cloud} save={save} onExportDevice={exportSave} onOpenEventControls={()=>{cloud.setOpen(false);changeTab("events");}}/></React.Suspense>}
  {importNotice&&<div role={importNotice.ok?"status":"alert"} className={"save-import-notice "+(importNotice.ok?"success":"failure")}>
    <strong>{importNotice.ok?"SAVE IMPORT COMPLETE":"SAVE IMPORT NOT COMPLETED"}</strong>
    <span>{importNotice.text}</span>
    <button aria-label="Dismiss import notice" onClick={()=>setImportNotice(null)}>✕</button>
  </div>}
  {message&&<div role="status" className="toast">{message}</div>}
 </div>;
}
