import {CAMPAIGN_RACK_CAP} from './facilityState.js';
export const CAMPAIGN_STAGE_LIMIT=10000;
const STAGES_PER_TIER=1000;
export function campaignStageTier(stageNumber){
 const value=Math.min(CAMPAIGN_STAGE_LIMIT,Math.max(1,Math.floor(Number(stageNumber)||1)));
 return Math.floor((value-1)/STAGES_PER_TIER)+1;
}
export function campaignRackGrant(tier){
 const band=Math.min(10,Math.max(1,Math.floor(Number(tier)||1)));
 return 100+Math.round(50*(band-1)/9);
}
export function campaignClearedStages(stage){
 const value=Math.floor(Number(stage));
 if(!Number.isSafeInteger(value)||value<1)return 0;
 return Math.min(CAMPAIGN_STAGE_LIMIT,value-1);
}
export function campaignMilestoneCount(stage){return Math.floor(campaignClearedStages(stage)/100)}
export function campaignRackFormula(stage){
 let total=0;
 for(let index=1;index<=campaignMilestoneCount(stage);index++){
  total+=campaignRackGrant(campaignStageTier(index*100));
  if(total>=CAMPAIGN_RACK_CAP)return CAMPAIGN_RACK_CAP;
 }
 return total;
}
export function campaignRackView(save){
 const bonus=campaignRackFormula(save?.stage),count=campaignMilestoneCount(save?.stage),room=CAMPAIGN_RACK_CAP-bonus,cleared=(count+1)*100;
 const next=room>0&&cleared<=CAMPAIGN_STAGE_LIMIT?{cleared,tier:campaignStageTier(cleared),grant:Math.min(campaignRackGrant(campaignStageTier(cleared)),room)}:null;
 return {bonus,cap:CAMPAIGN_RACK_CAP,milestones:count,next};
}
export function campaignRackSummary(save){
 const view=campaignRackView(save);
 if(view.next&&!view.bonus)return `Next +${view.next.grant} at ${view.next.cleared.toLocaleString('en-AU')} cleared`;
 if(!view.next)return `+${view.bonus} campaign rack${view.bonus===1?'':'s'} (maximum)`;
 return `+${view.bonus} campaign · next +${view.next.grant} at ${view.next.cleared.toLocaleString('en-AU')} cleared`;
}
