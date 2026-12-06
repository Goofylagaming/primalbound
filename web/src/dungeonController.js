import {reviewDungeonRun,beginDungeonRun,startDungeonFloor,createDungeonBattle,resolveDungeonFloor,collectDungeonRun} from "./dungeonRuns.js";

export function enterDungeonExpedition(save,id,setSave,showMessage){
 const now=Date.now(),review=reviewDungeonRun(save,id,now),result=beginDungeonRun(save,review,now);
 if(!result.ok){showMessage(result.reason);return result;}
 setSave(previous=>{const latest=beginDungeonRun(previous,review,now);return latest.ok?latest.save:previous;});
 showMessage("Dungeon prepared. Entry paid once; crew, route and rewards are fixed.");return result;
}

export async function startDungeonEncounter({id,save,readSave,combat,battleStartLock,setBattlePreparing,setSave,setCombat,setPaused,loadCombatEngine,showMessage}){
 if(battleStartLock.current||combat)return;
 battleStartLock.current=true;setBattlePreparing(true);
 try{
  const requestedFloor=save.dungeons?.active?.cleared;
  await loadCombatEngine();const current=readSave?.()||save;
  if(current.dungeons?.active?.id!==id||current.dungeons.active.cleared!==requestedFloor){showMessage("Your dungeon changed while combat was loading. Review the route again.");return;}
  const prepared=startDungeonFloor(current,id);if(!prepared.ok){showMessage(prepared.reason);return;}
  const battle=createDungeonBattle(prepared.run);
  setSave(previous=>{const latest=startDungeonFloor(previous,id);return latest.ok?latest.save:previous;});
  setCombat(battle);setPaused(false);
 }catch(error){showMessage(error.message||"Unable to start dungeon floor.");}
 finally{battleStartLock.current=false;setBattlePreparing(false);}
}

export function finishDungeonBattle(save,combat,progressed,setSave,setCombat,showMessage){
 const result=resolveDungeonFloor(save,combat.dungeonRunId,combat.dungeonFloor,progressed);
 if(!result.ok){showMessage(result.reason);setCombat({...progressed,autoNext:null});return;}
 setSave(previous=>{const latest=resolveDungeonFloor(previous,combat.dungeonRunId,combat.dungeonFloor,progressed);return latest.ok?latest.save:previous;});
 const run=result.save.dungeons.active,line=result.won?(run.status==="ready"?"GUARDIAN CLEARED · Collect your dungeon rewards.":"FLOOR CLEARED · Living crew recovered 20% maximum Health."):"CREW WITHDREW · Collect Bones for cleared floors.";
 const feed=progressed.feed.map(entry=>entry==="VICTORY — rewards collected!"?"VICTORY — dungeon rewards held until collection.":entry);
 setCombat({...progressed,feed:[...feed,line].slice(-8),autoNext:null,lootDrops:[],dungeonStatus:run.status});showMessage(line);
}

export function collectDungeonExpedition(save,id,setSave,showMessage){
 const now=Date.now(),result=collectDungeonRun(save,id,now);if(!result.ok){showMessage(result.reason);return result;}
 setSave(previous=>{const latest=collectDungeonRun(previous,id,now);return latest.ok?latest.save:previous;});
 const {reward,victory}=result.report;showMessage(`${victory?"Dungeon cleared":"Expedition ended"}: +${reward.bones.toLocaleString("en-AU")} Bones · ${reward.essence} Prime · ${reward.shards} Shards.`);return result;
}
