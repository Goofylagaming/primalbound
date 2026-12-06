import {EXPEDITION_MILESTONES} from './encounterMilestones.js';

const ROUTES=['battle','elite','rest','fossil','event'];
export const RIFT_PERKS=['fury','ward','renewal'];
export const RIFT_TITLES=[
 {depth:5,title:'Rift Delver'},
 {depth:15,title:'Rift Vanguard'},
 {depth:30,title:'Rift Legend'},
];

function mix(seed,depth){
 let value=(seed^Math.imul(depth,0x9e3779b1))>>>0;
 value=Math.imul(value^(value>>>16),0x21f0aaad);
 return (value^(value>>>15))>>>0;
}

export function riftRoutes(seed,depth){
 const next=depth+1;
 if(next%5===0)return ['guardian'];
 const roll=mix(seed,next);
 const first=roll%ROUTES.length;
 return [ROUTES[first],ROUTES[(first+1+((roll>>>8)%(ROUTES.length-1)))%ROUTES.length]];
}

export function riftThreat(depth,route){
 const multiplier=route==='guardian'?1.35:route==='elite'?1.18:1;
 const deepScaling=1+Math.max(0,depth-250)/250;
 return 1.06**Math.min(depth,250)*deepScaling*multiplier;
}

export function riftRouteReward(route,depth){
 if(route==='fossil')return Math.min(180,60+5*depth);
 return {battle:100,elite:150,guardian:300}[route]??0;
}

export function riftEventPerk(seed,depth){
 return RIFT_PERKS[mix(seed,depth)%RIFT_PERKS.length];
}

const guardians=[
 {name:'Rift Faultkeeper',rank:'biome-guardian',weakness:'Poison',resistance:'Bleed'},
 {name:'Rift Sunderer',rank:'major-boss',weakness:'Bleed',resistance:'Poison'},
 {name:'Rift Packbreaker',rank:'mini-boss',weakness:'Poison',resistance:'Bleed'},
];

export function riftGuardian(seed,depth){
 const guardian=guardians[(seed%guardians.length+Math.floor(depth/5)-1)%guardians.length];
 const mechanic=EXPEDITION_MILESTONES.find(rank=>rank.id===guardian.rank).mechanic;
 return {...guardian,mechanic};
}
