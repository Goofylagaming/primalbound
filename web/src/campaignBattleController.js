import {flushSync} from 'react-dom';
import {encounters,expeditionAscension} from './game.js';
import {combatPower} from './endgame.js';
import {hasMutantLootCapacity} from './equipmentCatalog.js';
export async function launchCampaignBattle({index,autoFromVictory=false,battleStartLock,readSave,readCombat,setBattlePreparing,loadActionModule,loadCombatEngine,setCombat,setPaused,showMessage}){
  if(!Number.isInteger(index)||index<1||index>encounters.length)return false;
  if(battleStartLock.current)return false;
  if(!autoFromVictory&&readCombat()&&!readCombat().ended)return false;
  battleStartLock.current=true;setBattlePreparing(true);
  try{
   await import('./campaignBattleOutcome.js'); // Load settlement before allowing a live fight to start.
   if(!await loadActionModule("equipment"))return false;
   const engine=await loadCombatEngine(),latest=readSave();
   if(autoFromVictory&&readCombat()!==autoFromVictory)return false;
   if(latest.offlineJourney){showMessage('Resolve or cancel the prepared Offline Journey before starting a battle.');return false;}
   if(!autoFromVictory&&readCombat()&&!readCombat().ended)return false;
   if(index>latest.stage){showMessage("Clear the previous stage first");return false;}
   const members=(latest.formation||latest.active),liveParty=members.map(id=>latest.dinos.find(d=>d.id===id&&d.owned)).filter(Boolean);
   if(autoFromVictory&&!autoFromVictory.blockChain){
    const livePower=combatPower(liveParty,latest.idle,latest.inventory,latest.titans,latest)*expeditionAscension(latest.stage);
    const decision=engine.reviewJourneyContinuation(latest,autoFromVictory,encounters[index-1],livePower,Date.now(),members);
    if(!decision.next){setCombat(previous=>previous===autoFromVictory?{...previous,autoNext:null,autoStopReason:decision.reason}:previous);showMessage(decision.reason);return false;}
   }
   if(!hasMutantLootCapacity(latest,encounters[index-1])){showMessage("Free gear space before this mutant fight: two slots for a first clear, one for a replay.");return false;}
   const battle={...engine.createBattle(encounters[index-1],liveParty,latest),journeyCount:autoFromVictory?(autoFromVictory.journeyCount||1)+1:1,...(autoFromVictory?.blockChain&&autoFromVictory.campaignRun?{campaignRun:autoFromVictory.campaignRun}:{})};
   let committed=false;
   flushSync(()=>setCombat(previous=>{if(autoFromVictory&&previous!==autoFromVictory)return previous;committed=true;return battle;}));
   if(committed)setPaused(false);
   return committed;
  }catch(error){showMessage(error.message||"Unable to start battle");return false;}
  finally{battleStartLock.current=false;setBattlePreparing(false);}
 }
