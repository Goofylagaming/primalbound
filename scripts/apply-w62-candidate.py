"""One-shot, hash-checked integration on the private W62 preparation branch.
This file and its preparation workflow are removed before the candidate commit.
"""
from pathlib import Path
import hashlib

HASHES = {
 'web/src/BattlePresentation.jsx':'26b5e184b7b25ed58322d7a7ecd05b70dcba4ac1',
 'web/src/App.jsx':'8bc787badf142901d478094813288899248c595a',
 'web/src/WorldExpeditionPage.jsx':'18c66e14e1c3ead828bcc64b4b85091af37d0ff0',
 'web/src/combatV2.js':'97494cbc39f9a199902c08af0e869833e570f81b',
 'web/src/game.js':'ccedf37a340079367dd853fa56fe7f8fd9aa8e35',
 'web/src/offlineJourney.js':'2e93c7c5d53bae3ca228eeb3e35d6497e37dead1',
 'web/src/journeyLoadout.js':'b96011942acb3957e1d6b8e099921da60c83bdf0',
 'web/src/journeyLoadoutState.js':'b9e517d7c0fae4f46fc8f8d6b62d6151327ecd00',
}
texts={}
for name,expected in HASHES.items():
 raw=Path(name).read_bytes()
 actual=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
 if actual!=expected: raise RuntimeError(f'{name}: source changed; refusing to patch {actual}')
 texts[name]=raw.decode()
def replace(name,old,new):
 if texts[name].count(old)!=1: raise RuntimeError(f'{name}: expected exactly one patch anchor: {old[:90]!r}')
 texts[name]=texts[name].replace(old,new)

p='web/src/BattlePresentation.jsx'
replace(p,"            <h3>{combat.victory?'VICTORY':'DEFEAT'}</h3><strong>{result.title}</strong>","            <h3>{combat.victory?'VICTORY':'DEFEAT'}</h3><strong>{result.title}</strong>\n            {combat.autoStopReason&&<p role=\"status\" data-testid=\"journey-battle-stop\">Auto Journey stopped: {combat.autoStopReason}</p>}")

p='web/src/game.js'
texts[p]="import {normalizeJourneyAutomation} from './journeyAutomationState.js';\n"+texts[p]
replace(p,'return {...fresh,...restoreFlootRecord(raw),','const journeyAutomation=normalizeJourneyAutomation(raw.journeyAutomation);\nreturn {...fresh,...(journeyAutomation?{journeyAutomation}:{}),...restoreFlootRecord(raw),')

p='web/src/combatV2.js'
texts[p]="import {journeyAutoDecision} from './journeyAutomationRuntime.js';\nexport {journeyConfigurationKey} from './journeyAutomationState.js';\n"+texts[p]
start=texts[p].index('export function campaignAutoNext(')
assert texts[p][start:].count('export function')==1
texts[p]=texts[p][:start]+'''export function campaignAutoDecision(wonStage,next,packPower,save,now,lootCount=0,units=[],completedBattles=0){
 return journeyAutoDecision({wonStage,next,packPower,save,now,lootCount,units,completedBattles,tierSize:STAGES_PER_TIER});
}
export function campaignAutoNext(wonStage,next,packPower,save,now,lootCount=0,units=[],completedBattles=0){
 return campaignAutoDecision(wonStage,next,packPower,save,now,lootCount,units,completedBattles).next;
}
'''
# Remove now-unused imports without pulling any activity into startup.
replace(p,'import {autoJourneyNext,settleStamina} from "./progression.js";\n','')
replace(p,'import {inventoryCapacity} from "./facilityState.js";\n','')

p='web/src/offlineJourney.js'
texts[p]="import {readJourneyLimits} from './journeyAutomationState.js';\n"+texts[p]
replace(p,'createBattle,advanceBattle,campaignAutoNext','createBattle,advanceBattle,campaignAutoDecision')
replace(p,'const input=trainingStateKey(save)+JSON.stringify(rules);',"const input=trainingStateKey(save)+JSON.stringify(rules)+(save.journeyAutomation?JSON.stringify(readJourneyLimits(save)):'');")
replace(p," const attempts=Math.min(limit,Math.floor((now-pending.at)/minute));"," if(!Number.isSafeInteger(now)||now<pending.at||now>=8e15)return fail('Invalid Offline Journey time. The prepared run was kept.');\n const attempts=Math.min(limit,Math.floor((now-pending.at)/minute));")
replace(p,'const next=campaignAutoNext(encounter.global,encounters[encounter.global],power,{...current,stamina:pending.stamina},at,drops.length,fight.units);','const decision=campaignAutoDecision(encounter.global,encounters[encounter.global],power,{...current,stamina:pending.stamina},at,drops.length,fight.units,i+1);')
replace(p,"if(!next){reason='Auto Journey stopped before the next fight.';break;}","if(!decision.next){reason=decision.reason;break;}")

p='web/src/journeyLoadoutState.js'
texts[p]="import {validJourneyLimits} from './journeyAutomationState.js';\n"+texts[p]
replace(p,' return {members:[...value.members],'," if(value.limits!==undefined&&!validJourneyLimits(value.limits))throw Error('Invalid Journey loadout limits. The original save was kept.');\n return {...(value.limits?{limits:{...value.limits}}:{}),members:[...value.members],")
p='web/src/journeyLoadout.js'
texts[p]="import {readJourneyLimits,normalizeJourneyAutomation,freshJourneyAutomation} from './journeyAutomationState.js';\n"+texts[p]
replace(p,' return {...save,journeyLoadout:normalizeJourneyLoadout({...save,members:formationOrder(save)})};',' const limits=readJourneyLimits(save);\n return {...save,journeyLoadout:normalizeJourneyLoadout({...save,members:formationOrder(save),...(limits?{limits}: {})})};')
replace(p,' const {members,...rules}=loadout;',' const {members,limits,...rules}=loadout;\n const journeyAutomation=limits?{...(normalizeJourneyAutomation(save.journeyAutomation)||freshJourneyAutomation()),limits}:null;')
replace(p,'return {ok:true,save:{...save,...rules,active:','return {ok:true,save:{...save,...rules,...(journeyAutomation?{journeyAutomation}:{}),active:')

p='web/src/WorldExpeditionPage.jsx'
replace(p,'const ExpeditionWorldMap=React.lazy(', 'const JourneyAutomationPanel=React.lazy(()=>import("./JourneyAutomationPanel.jsx"));\nconst ExpeditionWorldMap=React.lazy(')
replace(p,'export default function WorldExpeditionPage({onOfflineJourney,','export default function WorldExpeditionPage({onJourneyProfile,journeyStatus,onOfflineJourney,')
replace(p,'    <section className="panel auto-modes">','    {workspace===\'settings\'&&<React.Suspense fallback={<p role="status">Loading Journey profiles…</p>}><JourneyAutomationPanel save={save} blocked={battleActive||battlePreparing} onAction={onJourneyProfile} status={journeyStatus}/></React.Suspense>}\n    <section className="panel auto-modes">')
replace(p,'Stop when gear storage is at least 90% full','Stop when gear storage reaches the configured percentage (90% for legacy settings)')

p='web/src/App.jsx'
replace(p,' const [paused,setPaused]=useState(false);',''' const [paused,setPaused]=useState(false);
 const [journeyStatus,setJourneyStatus]=useState(null);
 const journeyReadyRef=useRef(null),pausedJourneyRef=useRef(false);
 useEffect(()=>{pausedJourneyRef.current=paused;},[paused]);''')
replace(p,' async function manageOfflineJourney(action){',''' async function manageJourneyProfile(action){
  try{
   const api=await import('./journeyAutomationProfiles.js');
   const result=commitCheckedAction(current=>api.journeyProfileAction(current,action,{battleActive:Boolean(currentCombatRef.current),battlePreparing:battleStartLock.current}));
   if(result.ok&&['preset','apply','limits'].includes(action.kind)){journeyReadyRef.current=null;setJourneyStatus(null);}
   return result;
  }catch{return {ok:false,reason:'Journey profiles could not load. Existing rules were kept.'};}
 }
 async function manageOfflineJourney(action){''')
start=texts[p].index(' async function startBattle(index,autoFromVictory=false){')
end=texts[p].index(' async function startPrimeTrial(id){',start)
texts[p]=texts[p][:start]+''' async function startBattle(index,autoFromVictory=false){
  const requestedSave=dungeonSaveRef.current,expectedCombat=currentCombatRef.current;
  const stop=reason=>{setJourneyStatus(previous=>({completed:previous?.completed||0,reason}));showMessage(reason);return false;};
  if(!Number.isInteger(index)||index<1||index>encounters.length||index>requestedSave.stage)return stop("Clear the previous stage first.");
  if(battleStartLock.current||expectedCombat&&!expectedCombat.ended)return false;
  if(autoFromVictory&&(expectedCombat!==autoFromVictory||!autoFromVictory.ended||!autoFromVictory.victory||autoFromVictory.autoNext!==index||journeyReadyRef.current!==requestedSave))return stop('Journey stopped because campaign settings or progress changed. Start a fight to continue.');
  if(!hasMutantLootCapacity(requestedSave,encounters[index-1]))return stop('Free gear space before this mutant fight: two slots for a first clear, one for a replay. Your set drops need room.');
  battleStartLock.current=true;setBattlePreparing(true);
  try{
   if(!await loadActionModule("equipment"))return false;
   const engine=await loadCombatEngine();
   if(dungeonSaveRef.current!==requestedSave||currentCombatRef.current!==expectedCombat)return stop('The campaign changed while battle tools loaded. Start the fight again.');
   const currentParty=(requestedSave.formation||requestedSave.active).map(id=>requestedSave.dinos.find(d=>d.id===id&&d.owned)).filter(Boolean);
   const key=engine.journeyConfigurationKey(requestedSave);
   if(autoFromVictory){
    if(pausedJourneyRef.current||!autoFromVictory.journeyRun||autoFromVictory.journeyRun.key!==key)return stop('Journey stopped because its rules, pack or pause state changed.');
    if(requestedSave.stage!==index||autoFromVictory.index+1!==index)return stop('The campaign frontier changed. Start a new Journey.');
    const currentPower=combatPower(currentParty,requestedSave.idle,requestedSave.inventory,requestedSave.titans)*expeditionAscension(requestedSave.stage);
    const decision=engine.campaignAutoDecision(autoFromVictory.index,encounters[index-1],currentPower,{...requestedSave,stage:autoFromVictory.index},Date.now(),0,autoFromVictory.units,autoFromVictory.journeyRun.completed);
    if(!decision.next)return stop(decision.reason);
   }
   const journeyRun=autoFromVictory?autoFromVictory.journeyRun:{completed:0,key};
   const battle={...engine.createBattle(encounters[index-1],currentParty,requestedSave),journeyRun};
   setCombat(previous=>previous===expectedCombat?battle:previous);setPaused(false);
   setJourneyStatus({completed:journeyRun.completed,reason:'Fighting stage '+index+'.'});
   journeyReadyRef.current=null;
   return true;
  }catch(error){return stop(error.message||'Unable to start battle.');}
  finally{battleStartLock.current=false;setBattlePreparing(false);}
 }
'''+texts[p][end:]
replace(p,'    const nextAuto=combatEngineModule.campaignAutoNext(combat.index,next,packPower,save,completedAt,drops.length,progressed.units);','''    const completed=(combat.journeyRun?.completed||0)+1;
    const decision=combatEngineModule.campaignAutoDecision(combat.index,next,packPower,save,completedAt,drops.length,progressed.units,completed);
    const changed=combat.journeyRun&&combat.journeyRun.key!==combatEngineModule.journeyConfigurationKey(save);
    const nextAuto=changed?null:decision.next;
    const stopReason=changed?'Journey stopped because its rules or pack changed.':decision.reason;''')
replace(p,'    setSave(prev=>gear.awardCampaignVictory(prev,e,progressed,drops,completedAt));','''    if(!nextAuto)lines.push('Auto Journey: '+stopReason);
    flushSync(()=>setSave(prev=>gear.awardCampaignVictory(prev,e,progressed,drops,completedAt)));
    journeyReadyRef.current=dungeonSaveRef.current;
    setJourneyStatus({completed,reason:stopReason});''')
replace(p,'setCombat({...progressed,feed:lines.slice(-8),autoNext:nextAuto,lootDrops:drops,firstClearReward:reward,spotlightBones});','setCombat({...progressed,feed:lines.slice(-8),autoNext:nextAuto,autoStopReason:nextAuto?null:stopReason,journeyRun:{completed,key:combat.journeyRun?.key||combatEngineModule.journeyConfigurationKey(save)},lootDrops:drops,firstClearReward:reward,spotlightBones});')
replace(p,'   }else{setCombat(progressed);}',"   }else{if(lost){journeyReadyRef.current=null;setJourneyStatus({completed:combat.journeyRun?.completed||0,reason:'The pack was defeated. Review the pack before starting another Journey.'});}setCombat(progressed);}")
replace(p,'save.healthStop,save.facilities','save.healthStop,save.journeyAutomation,save.facilities')
replace(p,'  if(!combat?.ended||!combat.victory||!combat.autoNext)return;','  if(!combat?.ended||!combat.victory||!combat.autoNext||paused)return;')
replace(p,'   chooseStage(next);\n   if(!await startBattle(next,combat))setCombat(previous=>previous===combat?{...previous,autoNext:null}:previous);','   if(await startBattle(next,combat))chooseStage(next);\n   else setCombat(previous=>previous===combat?{...previous,autoNext:null}:previous);')
replace(p,' },[combat]);',' },[combat,paused]);')
replace(p,'<WorldExpeditionPage onOfflineJourney=', '<WorldExpeditionPage onJourneyProfile={manageJourneyProfile} journeyStatus={journeyStatus} onOfflineJourney=')
replace(p,'onStopAuto={()=>setCombat(x=>({...x,autoNext:null}))}',"onStopAuto={()=>{journeyReadyRef.current=null;setJourneyStatus(previous=>previous?{...previous,reason:'Stopped by you.'}:null);setCombat(x=>x?{...x,autoNext:null}:x);}}")

for name,text in texts.items():Path(name).write_text(text)
print('W62 integration applied to exactly '+str(len(texts))+' hash-verified Web source files.')
