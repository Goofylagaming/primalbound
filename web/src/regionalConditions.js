import {REGIONAL_IDS,REGIONAL_STEP_CAP,normalizeRegionalConditions,regionalStep} from './regionalConditionState.js';
import {validRegionalDispatchResearch} from './regionalResearch.js';
export const REGIONAL_PROFILES=Object.freeze([
 Object.freeze({id:'fair',name:'Fair conditions',power:1,reward:1,rareBonus:0,herbs:0,stones:0}),
 Object.freeze({id:'wet',name:'Wet conditions',power:1.08,reward:.92,rareBonus:.10,herbs:1,stones:0}),
 Object.freeze({id:'dry',name:'Dry conditions',power:1.10,reward:1.08,rareBonus:-.04,herbs:0,stones:1}),
 Object.freeze({id:'rough',name:'Rough conditions',power:1.18,reward:1.12,rareBonus:.04,herbs:1,stones:1})
]);
const labels=[
 ['Clear Canopy','Rainwater Tracks','Dry Leaf Trail','Forest Squall'],
 ['Quiet Vents','Steam Drift','Ashfall','Cinder Gales'],
 ['Low Tide','Swollen Channels','Exposed Banks','Delta Storm'],
 ['Calm Flurries','Thawwater','Brittle Ice','Whiteout'],
 ['Quiet Ridge','Steam Rain','Glass Dust','Ash Lightning'],
 ['Still Caverns','Crystal Drip','Dust Bloom','Echo Quake'],
 ['Clear Savanna','Wet Season','Dry Heat','Thunderfront'],
 ['Calm Shores','Rising Surf','Low Water','Storm Surge'],
 ['Quiet Skies','Rain Sheets','Dry Updraft','Lightning Gales'],
 ['Calm Mangroves','High Water','Exposed Roots','Night Squall'],
 ['Clear Wastes','Fossil Wash','Bone Dust','Gravewind'],
 ['Clear Plateau','Cloudfall','Dry Air','Starlight Tempest'],
 ['Calm Reef','Deep Surge','Exposed Shelf','Abyssal Current'],
 ['Sheltered Isles','Monsoon Channels','Salt Haze','Cyclone Wake'],
 ['Stable Seam','Rift Dew','Charged Dust','Phase Storm'],
 ['Clear Courtyard','Resin Drip','Amber Dust','Canopy Tremor'],
 ['Still Jungle','Rootwater','Dry Vines','Branchfall'],
 ['Calm Vents','Acid Mist','Sulfur Dust','Vent Surge'],
 ['Clear Moon','Crater Dew','Moon Dust','Gravity Gale'],
 ['Quiet Throne','Ancient Downpour','Crown Dust','Firstlight Storm']
];
export function regionalOutlook(save,biomeId,offset=0){
 const index=REGIONAL_IDS.indexOf(biomeId);if(index<0||!Number.isSafeInteger(offset)||offset<0||offset>3)return null;
 const step=regionalStep(save,biomeId),profileIndex=(index+step+offset)%REGIONAL_PROFILES.length,profile=REGIONAL_PROFILES[profileIndex];
 return {version:1,biomeId,step,profileId:profile.id,name:labels[index][profileIndex],power:profile.power,reward:profile.reward,rareBonus:profile.rareBonus,herbs:profile.herbs,stones:profile.stones};
}
export function regionalModifier(save,biomeId){const weather=regionalOutlook(save,biomeId);return weather?{id:'regional-weather',name:weather.name,power:weather.power,reward:weather.reward,rareBonus:weather.rareBonus,herbs:weather.herbs,stones:weather.stones,weather}:null;}
export function settleRegionalCondition(save,operation){
 const state=normalizeRegionalConditions(save.regionalConditions),weather=operation.weather;
 if(!validRegionalDispatchResearch(weather,operation.researchBenefits))return {ok:false,reason:'This operation has invalid frozen regional research. Its cargo remains held.'};
 if(!weather)return operation.modifierId==='regional-weather'?{ok:false,reason:'This operation is missing frozen weather. Its cargo remains held.'}:{ok:true,state};
 if(operation.modifierId!=='regional-weather'||weather.version!==1||weather.biomeId!==operation.biomeId||!REGIONAL_IDS.includes(weather.biomeId)||!Number.isSafeInteger(weather.step)||weather.step<0||weather.step>REGIONAL_STEP_CAP||!REGIONAL_PROFILES.some(profile=>profile.id===weather.profileId))return {ok:false,reason:'This operation has invalid frozen weather. Its cargo remains held.'};
 if(weather.step!==regionalStep(save,weather.biomeId)||weather.profileId!==regionalOutlook(save,weather.biomeId).profileId)return {ok:false,reason:'This region’s outlook changed. Your cargo remains held for review.'};
 const expected=regionalOutlook(save,weather.biomeId);
 if(Object.keys(expected).some(key=>weather[key]!==expected[key]))return {ok:false,reason:'This operation has inconsistent frozen weather. Its cargo remains held.'};
 if(operation.cleared<1)return {ok:true,state};
 return {ok:true,state:{...state,steps:{...state.steps,[weather.biomeId]:Math.min(REGIONAL_STEP_CAP,weather.step+1)}}};
}
