import {analyzeAncient,beginAncientHunt,startAncientBattle,resolveAncientBattle,collectAncientHunt} from './ancientHunts.js';
export async function ancientAction({action,readSave,combat,battleStartLock,setBattlePreparing,setSave,setCombat,setPaused,loadCombatEngine,showMessage}){
 if(action.type==='fight'){
  if(combat||battleStartLock.current)return;
  battleStartLock.current=true;setBattlePreparing(true);
  try{
   await loadCombatEngine();const current=readSave(),result=startAncientBattle(current,action.id);
   if(!result.ok){showMessage(result.reason);return;}
   setSave(previous=>{const next=startAncientBattle(previous,action.id);return next.ok?next.save:previous;});
   setCombat(result.battle);setPaused(false);
  }finally{battleStartLock.current=false;setBattlePreparing(false);}
  return;
 }
 const now=Date.now(),apply=save=>action.type==='analyze'?analyzeAncient(save,action.id):action.type==='begin'?beginAncientHunt(save,action.review,now):action.type==='collect'?collectAncientHunt(save,action.id,now):{ok:false,reason:'Unknown hunt action.'};
 const result=apply(readSave());if(!result.ok){showMessage(result.reason);return result;}
 setSave(previous=>{const next=apply(previous);return next.ok?next.save:previous;});
 showMessage(action.type==='analyze'?'Weakness analyzed. This Ancient Hunt is ready to prepare.':action.type==='begin'?'Hunt prepared. Entry paid once; crew, encounter and rewards are fixed.':result.report.victory?(result.report.firstClear?'Ancient conquered! Trophy, Codex record and relic blueprint unlocked.':'Ancient defeated again. Repeat rewards collected.'):'Hunt closed. No rewards or stamina refund.');return result;
}
export function finishAncientBattle(save,combat,progressed,setSave,setCombat,showMessage){
 const result=resolveAncientBattle(save,combat.ancientRunId,progressed);
 if(!result.ok){showMessage(result.reason);setCombat({...progressed,autoNext:null});return;}
 setSave(previous=>{const next=resolveAncientBattle(previous,combat.ancientRunId,progressed);return next.ok?next.save:previous;});
 const line=result.won?'ANCIENT DEFEATED · Return to Ancient Hunts to collect your rewards.':'HUNT ENDED · Your companions and equipment are safe.';
 const feed=progressed.feed.map(text=>text==='VICTORY — rewards collected!'?'VICTORY — Ancient rewards held until collection.':text);
 setCombat({...progressed,feed:[...feed,line].slice(-8),autoNext:null,lootDrops:[],ancientStatus:result.save.ancientHunts.active.status});showMessage(line);
}
