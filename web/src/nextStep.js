/** The first thing a new player has not done yet, or null once the basics are covered. */
export function nextStep(save){
 const owned=(save.dinos||[]).filter(d=>d.owned);
 const gathered=Object.values(save.campSkills?.skills||{}).some(skill=>skill.xp>0);
 if(!(save.wins>0)&&(save.stage||1)<=1)return {id:'fight',icon:'Compass',title:'Win your first fight',body:'Your pack is ready. Open the Expedition and start the first encounter.',action:'Open Expedition',to:'world'};
 if(owned.length&&owned.every(d=>d.level<=1)&&save.bones>=100)return {id:'grow',icon:'Sprout',title:'Level up a companion',body:'Spend Bones on Growth to make your pack hit harder before the next fight.',action:'Open Growth',to:'growth'};
 if(!gathered)return {id:'gather',icon:'Pickaxe',title:'Collect your first supplies',body:'Your camp gathers while you are away. Open the Homestead and collect what it found.',action:'Open Homestead',to:'camp'};
 if(owned.length<=3&&(save.stage||1)<=10)return {id:'hatch',icon:'Egg',title:'Grow your pack',body:'Eggs hatch into new companions. Visit the Hatchery to see what you can raise.',action:'Open Hatchery',to:'hatchery'};
 return null;
}
