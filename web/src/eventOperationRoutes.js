import {day,firstSaturday,rotationLength} from './eventWeekend.js';

export const OUTBREAK_REWARD=500;
export const EVENT_OPERATION_ROUTES=[
 {id:'regional-invasion',name:'Regional Invasion',week:2,typeId:'hunt',power:1.15,reward:1.3,herbs:0,stones:0},
 {id:'guardian-outbreak',name:'Guardian Outbreak',week:3,typeId:'hunt',power:1.2,reward:1.15,herbs:0,stones:0},
 {id:'special-operation',name:'Special Operation',week:5,typeId:'escort',power:1.1,reward:1.25,herbs:0,stones:0},
];

export function eventRouteStart(route,now){
 const elapsed=now-firstSaturday;
 const week=Math.floor(elapsed/(7*day));
 return elapsed>=0&&week%rotationLength===route.week&&elapsed%(7*day)<2*day
  ?firstSaturday+week*7*day:null;
}
export const eventRouteAvailable=(route,now)=>eventRouteStart(route,now)!==null;
