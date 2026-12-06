import {ACTIVITIES,MASTERY,OFFLINE_CAP_MS} from './campSkills.js';
import {LOGIN_REWARDS} from './dailyLogin.js';
import {BREW_BONES,BREW_HERBS,BREW_AMOUNT,REST_AMOUNT} from './staminaRecovery.js';
import {PRIME_GROWTH,PRIME_ESSENCE_COST} from './growth.js';
import {STAMINA_REGEN_MS,STAMINA_CAP} from './progressionState.js';

const ratesFor=skill=>ACTIVITIES.filter(activity=>activity.skill===skill).map(activity=>`${activity.amount} ${activity.resource==='bones'?'Bones':activity.resource==='herbs'?'Herbs':'Stone'} / ${activity.ms/60000} min${activity.level>1?` (Homestead skill ${activity.level}+)`:''}`).join(' · ');
const offlineHours=OFFLINE_CAP_MS/3600000;
const maxGatherBonus=MASTERY.at(-1).gatherPercent;
const loginSummary=LOGIN_REWARDS.map(day=>`${day.label}: ${Object.entries(day.reward).map(([key,value])=>`${value} ${{bones:'Bones',essence:'Prime Essence',shards:'Mutation Shards',herbs:'Herbs',stones:'Stone'}[key]||key}`).join(' + ')}`).join(' · ');

export const RESOURCE_GUIDE=Object.freeze([
 {id:'bones',label:'Bones',balance:save=>save?.bones||0,summary:'The main supply for growing your pack and improving the outpost.',sources:[
  {title:'Campaign victories',text:'Win expedition encounters for the Bone reward shown before the fight. Tier multipliers and guardian rank bonuses are included in that amount.',actions:[['world','Open Expedition']]},
  {title:'Fossil Quarry',text:`${ratesFor('fossils')}. Gathering can continue offline for up to ${offlineHours} hours at the start. Every 1,000 campaign stages adds 2 hours, up to 24 hours from stage 6,000; Fossil Excavation mastery raises the yield by up to ${maxGatherBonus}%.`,actions:[['camp','Open Homestead']]},
  {title:'Contracts and rewards',text:'Claim daily and weekly field contracts, Sanctuary mission returns, login rewards, and one-time tier completion caches.',actions:[['contracts','Open Field Contracts'],['roster','Open Sanctuary']]}
 ],uses:[{text:'Train creatures and increase growth',tab:'growth'},{text:'Recruit creatures and manage your roster',tab:'roster'},{text:'Craft gear and outpost supplies',tab:'camp'},{text:'Buy gene traits and other upgrades',tab:'mutations'}]},
 {id:'essence',label:'Prime Essence',balance:save=>save?.essence||0,summary:'A rare resource used to awaken Prime forms.',sources:[
  {title:'Expeditions and dungeons',text:'Dungeon full clears hold Prime Essence until you collect from the route board; retreat grants Bones only. Campaign rewards are shown before battle.',actions:[['world','Open Expedition'],['dungeons','Open Dungeons']]},
  {title:'Contracts and reward caches',text:'Some daily and weekly contracts, login rewards, and one-time tier completion caches grant Prime Essence.',actions:[['contracts','Open Field Contracts'],['overview','View login reward']]}
 ],uses:[{text:`Awaken a creature at ${PRIME_GROWTH}% growth for ${PRIME_ESSENCE_COST} Prime Essence`,tab:'forge'}]},
 {id:'shards',label:'Mutation Shards',balance:save=>save?.shards||0,summary:'A research supply for unlocking gene traits.',sources:[
  {title:'Guardians and dungeons',text:'Dungeon Shards require all five floors and collection. Guardian victories and some first clears include an extra bonus.',actions:[['world','Open Expedition'],['dungeons','Open Dungeons']]},
  {title:'Reward tracks',text:'Some login rewards, weekly contracts, and one-time tier completion caches award shards.',actions:[['contracts','Open Field Contracts'],['overview','View login reward']]}
 ],uses:[{text:'Unlock creature gene traits; each trait shows its shard and Bone cost.',tab:'mutations'}]},
 {id:'herbs',label:'Herbs',balance:save=>save?.idle?.herbs||0,summary:'Gathering material used for recovery and outpost recipes.',sources:[
  {title:'Forager’s Route',text:`${ratesFor('forage')}. Gathering can continue offline for up to ${offlineHours} hours at the start. Every 1,000 campaign stages adds 2 hours, up to 24 hours from stage 6,000; Foraging mastery raises yield by up to ${maxGatherBonus}%.`,actions:[['camp','Open Homestead']]},
  {title:'Field rewards',text:'Sanctuary missions, selected login rewards, and supply contracts also return Herbs.',actions:[['roster','Open Sanctuary'],['contracts','Open Field Contracts']]}
 ],uses:[{text:`Brew a tonic for +${BREW_AMOUNT} stamina using ${BREW_HERBS} Herbs and ${BREW_BONES} Bones`,tab:'camp'},{text:'Crafting, breeding, and outpost upgrades',tab:'camp'}]},
 {id:'stones',label:'Stone',balance:save=>save?.idle?.stones||0,summary:'A gathered building material for workshop and outpost progression.',sources:[
  {title:'Ancient Stone quarry',text:`${ratesFor('stone')}. Gathering can continue offline for up to ${offlineHours} hours at the start. Every 1,000 campaign stages adds 2 hours, up to 24 hours from stage 6,000; Quarrying mastery raises yield by up to ${maxGatherBonus}%.`,actions:[['camp','Open Homestead']]},
  {title:'Field rewards',text:'Sanctuary missions, selected login rewards, and supply contracts also return Stone.',actions:[['roster','Open Sanctuary'],['contracts','Open Field Contracts']]}
 ],uses:[{text:'Craft recipes and upgrade outpost facilities',tab:'camp'}]},
 {id:'stamina',label:'Stamina',balance:save=>save?.stamina?.value||0,summary:'Expedition energy. It is separate from your stored supplies.',sources:[
  {title:'Natural recovery',text:`Recover 1 stamina every ${STAMINA_REGEN_MS/60000} minutes, up to ${STAMINA_CAP}.`,actions:[['world','Open Expedition']]},
  {title:'Camp recovery',text:`A daily Camp Rest restores up to ${REST_AMOUNT}; a tonic restores up to ${BREW_AMOUNT}. Tonic ingredients are charged only when you brew it.`,actions:[['overview','Open Outpost'],['camp','Open Homestead']]}
 ],uses:[{text:'Expedition battles, sweeps, dungeons, and other challenges',tab:'world'}]}
].map(item=>Object.freeze({...item,sources:Object.freeze(item.sources.map(source=>Object.freeze({...source,actions:Object.freeze(source.actions.map(action=>Object.freeze(action)))}))),uses:Object.freeze(item.uses.map(use=>Object.freeze(use)))})));

export {loginSummary};
