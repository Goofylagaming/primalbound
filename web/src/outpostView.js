import {gatheringPreview,skillProgress,masteryProgress} from './campSkills.js';
/** Read-only dashboard selectors. No save migration, rewards or account writes. */
import {biomes, campaignPosition, encounters, idleYield, STAGES_PER_TIER} from './game.js';
import {DAILY_MISSIONS, dailyForNow, settleStamina, staminaNextIn, STAMINA_CAP,todayKey} from './progressionState.js';
import {BREW_BONES, BREW_HERBS, brewReadyIn} from './staminaRecovery.js';
import {inventoryCapacity} from './equipmentCatalog.js';

export const OUTPOST_NAV = [
 {label:'Fieldwork', items:[['overview','Outpost','LayoutDashboard'],['world','Expedition','Compass'],['operations','Expedition Operations','Compass'],['rift','Ancient Rift','Flame'],['training','Training Grounds','Target'],['camp','Homestead','Pickaxe'],['contracts','Field Contracts','CalendarDays'],['resources','Resource Guide','BookOpen'],['dungeons','Dungeons','Castle'],['hunts','Titan Hunts','Swords']]},
 {label:'Your creatures', items:[['roster','Sanctuary','PawPrint'],['codex','Creature Codex','BookOpen'],['growth','Growth','Sprout'],['equipment','Armoury','Shield'],['hatchery','Hatchery','Egg'],['talents','Talents','Star']]},
 {label:'Research & records', items:[['community','Community','Trophy'],['profile','Expedition Profile','Trophy'],['journal','Expedition Journal','BookOpen'],['mutations','Gene Traits','Dna'],['genetics','DNA Lab','FlaskConical'],['forge','Prime Forge','Flame'],['legacy','Legacy & Saves','BookOpen']]}
];
export const CAMP_JOBS = {
 fossils:{name:'Fossil Quarry',resource:'Bones',rate:'10 Bones / min',interval:60000},
 forage:{name:"Forager’s Route",resource:'Herbs',rate:'1 Herb / min',interval:60000},
 stone:{name:'Ancient Stone',resource:'Stone',rate:'1 Stone / 2 min',interval:120000}
};
const bounded=(n,max)=>Math.max(0,Math.min(max,Number(n)||0));
export function formatWait(ms) {
 const seconds=Math.max(0,Math.ceil((Number(ms)||0)/1000));
 if(seconds>=3600)return `${Math.floor(seconds/3600)}h ${Math.floor(seconds%3600/60)}m`;
 if(seconds>=60)return `${Math.floor(seconds/60)}m ${String(seconds%60).padStart(2,'0')}s`;
 return `${seconds}s`;
}
export function outpostView(save,now=Date.now()) {
 const position=campaignPosition(save.stage);
 const frontier=encounters[position.global-1];
 const cleared=bounded(save.stage-1,encounters.length);
 const tierCleared=bounded(cleared-position.tierIndex*STAGES_PER_TIER,STAGES_PER_TIER);
 const gathering=gatheringPreview(save,now),activity=gathering.activity;
 const percent=masteryProgress(gathering.state.skills[activity.skill]).gatherPercent;
 const job={name:activity.name,resource:activity.resource,rate:`${activity.amount} ${activity.resource==='bones'?'Bones':activity.resource==='herbs'?'Herbs':'Stone'} / ${activity.ms/60000} min${percent?' + '+percent+'% mastery':''}`,interval:activity.ms};
 const supplies={...gathering.reward,minutes:gathering.minutes,capReached:gathering.capReached};
 const cycle=gathering.cyclePercent,nextYield=gathering.nextMs;
 const stamina=settleStamina(save.stamina,now);
 const full=stamina.value>=STAMINA_CAP;
 const daily=dailyForNow(save.daily,now);
 const contracts=DAILY_MISSIONS.map(m=>({...m,value:bounded(daily[m.key],m.target),claimed:daily.claimed.includes(m.id),ready:!daily.claimed.includes(m.id)&&(daily[m.key]||0)>=m.target}));
 const eggs=save.hatchery?.eggs||[];
 const restUsed=save.recovery?.day===todayKey(now);
 const cooldown=brewReadyIn(save,now);
 return {position,frontier,biome:biomes[position.biome],cleared,tierCleared,tierPercent:tierCleared/STAGES_PER_TIER*100,
  complete:cleared===encounters.length,job,supplies,cycle,nextYield,
  hasSupplies:supplies.bones+supplies.herbs+supplies.stones>0,
  stamina,nextStamina:staminaNextIn(save.stamina,now),full,contracts,
  readyContracts:contracts.filter(m=>m.ready).length,
  eggs:eggs.length,readyEggs:eggs.filter(e=>e.readyAt<=now).length,
  nextEgg:eggs.filter(e=>e.readyAt>now).reduce((min,e)=>Math.min(min,e.readyAt-now),Infinity),
  gearCount:save.inventory?.items?.length||0,gearCap:inventoryCapacity(save),
  restDisabled:full||restUsed,restReason:full?'Stamina full':restUsed?'Rest used today':'Free · once per AEST day',
  brewDisabled:full||cooldown>0||(!(save.workshop?.tonics>0)&&((save.idle?.herbs||0)<BREW_HERBS||save.bones<BREW_BONES)),
  brewReason:full?'Stamina full':cooldown>0?`Ready in ${formatWait(cooldown)}`:save.workshop?.tonics>0?`Use stored tonic (${save.workshop.tonics} ready)`:`${BREW_HERBS} Herbs + ${BREW_BONES} Bones`
 };
}
