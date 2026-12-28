import {addSkillActions,skillProgress} from './campSkills.js';

/** Field skills grow from play the player already does: Tracking from campaign
 * victories (30 XP, 60 for a first clear) and Beastcraft from growth levels (10 XP each).
 * Every 10 levels adds 1% to the skill's bonus, so level 99 gives 9%.
 */
export const perkPercent=level=>level/10|0;
export const fieldPerk=(save,skill)=>perkPercent(skillProgress(save.campSkills.skills[skill]).level);
const credit=(save,skill,xp,actions)=>({...save,campSkills:addSkillActions(save.campSkills,skill,xp,actions)});

/** Adds Tracking XP and bonus Bones to a campaign result. An unchanged save is not a victory. */
export function applyTracking(before,after,e){
 return after===before?after:credit({...after,bones:after.bones+Math.floor(e.reward*fieldPerk(before,'tracking')/100)},'tracking',e.global===before.stage?60:30,1);
}

/** Adds Beastcraft XP and a Bones rebate to a successful growth purchase. */
export function applyBeastcraft(before,result,levels){
 if(!result.ok)return result;
 return {...result,save:credit({...result.save,bones:result.save.bones+Math.floor(result.cost*fieldPerk(before,'beastcraft')/100)},'beastcraft',10*levels,levels)};
}
