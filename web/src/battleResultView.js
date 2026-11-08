/** Presentation only: held cargo is not a wallet receipt. */
export function battleResultView(combat,encounter){
 if(!combat?.ended)return null;
 const base={reward:null,loot:[],showShards:false,heldCargo:null};
 if(combat.ancientRunId)return {...base,title:combat.victory?'ANCIENT REWARDS HELD':'REBUILD YOUR PACK',note:combat.victory?'Return to Ancient Hunts to collect the complete reward and record this clear.':'Your crew and equipment are safe. Entry stamina is not refunded.'};
 if(combat.dungeonRunId)return {...base,title:combat.victory?'DUNGEON FLOOR CLEARED':'REBUILD YOUR PACK',note:combat.victory?(combat.dungeonStatus==='ready'?'Guardian defeated. Collect your full dungeon rewards from the route board.':'Surviving companions recovered 20% maximum Health. Continue from the route board.'):'Retreat from the route board to collect Bones from cleared floors.'};
 if(!combat.victory)return {...base,title:'REBUILD YOUR PACK',note:'Train, evolve or upgrade your dinosaurs and try again.'};
 if(combat.operationId)return {...base,title:'FIELD CARGO SECURED',heldCargo:{bones:combat.operationCargo?.bones||0,fossils:1},note:'Extract from Operations to collect.'};
 if(combat.primeTrialId)return {...base,title:combat.trialReward?'PRIME TRIAL REWARDS':'CHECK TRIAL RECORD',reward:combat.trialReward||null,showShards:true,note:combat.trialReward?(combat.trialFirstClear?'First-clear trial reward.':'Trial reward recorded for this attempt.'):'No trial reward receipt is available for this attempt. Review the Prime Forge record.'};
 if(combat.primeFrontierId)return {...base,title:combat.frontierReward?(combat.frontierFirstClear?'FRONTIER TROPHY EARNED':'FRONTIER REPLAY'):'CHECK FRONTIER RECORD',reward:combat.frontierReward||null,showShards:true,note:combat.frontierReward?(combat.frontierFirstClear?'First-clear Frontier reward.':'Replays do not award another trophy.'): 'No Frontier reward receipt is available for this attempt. Review the Prime Forge record.'};
 return {...base,title:'REWARDS EARNED',reward:{bones:encounter.reward+(combat.spotlightBones||0)+(combat.firstClearReward?.bones||0),essence:encounter.essence+(combat.firstClearReward?.essence||0),shards:encounter.boss?encounter.shards+(combat.firstClearReward?.shards||0):0},loot:combat.lootDrops||[],showShards:Boolean(encounter.boss),note:''};
}
