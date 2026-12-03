import {encounters,money} from './game.js';
import {dnaAmount,dnaKey} from './genetics.js';
import {appendClear,campaignRunForBattle,campaignRunResolution,campaignStageReceipt} from './campaignRun.js';
/** Normal campaign settlement only. Challenge ladders use their own ledger. */
export function finishCampaignBattle({save,e,combat,progressed,won=true,packPower,gear,engine,setSave,setCombat,showMessage,readCombat,now=Date.now()}){
 if(combat?.ladder||e?.difficultyChallenge||!progressed?.ended||readCombat()!==combat)return false;
 const victorious=won!==false&&progressed.victory===true;
 if(!victorious){
  if(e?.global!==save.stage){setCombat(progressed);return false;}
  const run=campaignRunForBattle(combat.campaignRun,e.global);
  const resolution=campaignRunResolution({run,stage:e.global,victory:false,frontier:true});
  setCombat({...progressed,autoNext:null,campaignRun:run,campaignSummary:resolution.summary});
  return false;
 }
 if(!gear){showMessage("Gear rewards are not ready. Please restart this fight.");setCombat({...progressed,autoNext:null});return;}
 const completedAt=now;
 const next=encounters[combat.index];
 const firstClear=e.global>=save.stage;
 const drops=[...gear.rollEncounterLoot(e,1),...(firstClear?gear.firstClearGuardianGear(e):[])];
 const decision=engine.campaignJourneyDecision(combat.index,next,packPower,save,completedAt,drops.length,progressed.units,combat.journeyCount||1);
 const reward=firstClear?e.firstClear:{bones:0,essence:0,shards:0};
 const spotlightBones=gear.campaignSpotlightBones(e,progressed,save.stage,completedAt);
 const settledStage=e.global===save.stage?e.global+1:save.stage;
 const room=Math.max(0,gear.inventoryCapacity({...save,stage:settledStage})-(save.inventory?.items?.length||0));
 const granted=drops.slice(0,room).filter(item=>item&&gear.gearDefinition(item.baseId));
 const dna=firstClear&&e.mutation&&!(save.claimed||[]).includes(dnaKey(e))?dnaAmount(e):0;
 const run=appendClear(campaignRunForBattle(combat.campaignRun,e.global),campaignStageReceipt(e,{firstClear,spotlightBones,drops:granted,dna}));
 const resolution=campaignRunResolution({run,stage:e.global,victory:true,frontier:firstClear,autoAdvance:!!save.autoAdvance,autoNext:decision.next,reason:decision.reason});
 const lines=[...progressed.feed];
 if(spotlightBones)lines.push("SPECIES SPOTLIGHT: +"+money(spotlightBones)+" Bones");
 if(dna)lines.push("DNA RESEARCH: +"+money(dna)+" fragments (first clear only)");
 if(firstClear&&e.boss)lines.push("FIRST CLEAR BONUS: +"+money(reward.bones)+" Bones, +"+reward.essence+" Prime, +"+reward.shards+" Shards");
 if(granted.length)lines.push("Found "+granted.map(item=>gear.gearDefinition(item.baseId)?.name).join(", ")+"!");
 if(resolution.autoNext&&!resolution.chain)lines.push("Auto-advance: next stage ready!");
 const autoStopReason=(resolution.chain||resolution.autoNext)?null:(resolution.replay||save.autoAdvance?decision.reason:null);
 setSave(prev=>gear.awardCampaignVictory(prev,e,progressed,drops,completedAt));
 setCombat({...progressed,feed:lines.slice(-8),autoNext:resolution.chain?resolution.chainIndex:resolution.autoNext,blockChain:resolution.chain,chainNote:resolution.toast,autoStopReason,lootDrops:drops,firstClearReward:reward,spotlightBones,...(resolution.chain||resolution.summary?{campaignRun:run}:{}),...(resolution.summary?{campaignSummary:resolution.summary}:{})});
 if(resolution.toast)showMessage(resolution.toast);
 return true;
}
