import {encounters,money} from './game.js';
import {dnaAmount} from './genetics.js';
/** Normal campaign settlement only. Challenge ladders use their own ledger. */
export function finishCampaignBattle({save,e,combat,progressed,packPower,gear,engine,setSave,setCombat,showMessage,readCombat,now=Date.now()}){
 if(combat?.ladder||e?.difficultyChallenge||!progressed?.ended||!progressed.victory||readCombat()!==combat)return false;
    if(!gear){showMessage("Gear rewards are not ready. Please restart this fight.");setCombat({...progressed,autoNext:null});return;}
    const completedAt=now;
    const next=encounters[combat.index];
    const firstClear=e.global>=save.stage;
    const drops=[...gear.rollEncounterLoot(e,1),...(firstClear?gear.firstClearGuardianGear(e):[])];
    const decision=engine.campaignJourneyDecision(combat.index,next,packPower,save,completedAt,drops.length,progressed.units,combat.journeyCount||1);
    const nextAuto=decision.next;
    const reward=firstClear?e.firstClear:{bones:0,essence:0,shards:0};
    const spotlightBones=gear.campaignSpotlightBones(e,progressed,save.stage,completedAt);
    const lines=[...progressed.feed];
    if(spotlightBones)lines.push("SPECIES SPOTLIGHT: +"+money(spotlightBones)+" Bones");
    if(firstClear&&e.mutation)lines.push("DNA RESEARCH: +"+dnaAmount(e)+" fragments (first clear only)");
    if(firstClear&&e.boss)lines.push("FIRST CLEAR BONUS: +"+money(reward.bones)+" Bones, +"+reward.essence+" Prime, +"+reward.shards+" Shards");
    if(drops.length)lines.push("Found "+drops.map(x=>gear.gearDefinition(x.baseId)?.name).join(", ")+"!");
    if(nextAuto)lines.push("Auto-advance: next stage ready!");
    setSave(prev=>gear.awardCampaignVictory(prev,e,progressed,drops,completedAt));
    setCombat({...progressed,feed:lines.slice(-8),autoNext:nextAuto,autoStopReason:nextAuto?null:decision.reason,lootDrops:drops,firstClearReward:reward,spotlightBones});

 return true;
}
