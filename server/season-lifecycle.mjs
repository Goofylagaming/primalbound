import {DISCOVERY_EPOCH,SEASON_DURATION,discoverySlot} from '../web/src/explorationCatalog.js';

// Version 1 deliberately retains the format-33 pilot contract. Arbitrary seasons
// need a separate ledger migration; accepting them here could reinterpret saves.
function configuredTimestamp(value,max){
 if(value===undefined||value==='')return null;
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.000Z$/.test(value))throw Error('Season Zero start must be a canonical UTC ISO timestamp.');
 const date=Date.parse(value);
 if(!Number.isSafeInteger(date)||date<DISCOVERY_EPOCH||date>max||new Date(date).toISOString()!==value)throw Error('Invalid Season Zero start date.');
 return date;
}
export function configuredSeasonStart(value){return configuredTimestamp(value,4102444800000);}
export function configuredSeason({legacyStart,config}={}){
 const oldStart=configuredSeasonStart(legacyStart);
 if(config===undefined||config==='')return oldStart===null?null:Object.freeze({version:1,id:'season-zero',startsAt:oldStart,endsAt:oldStart+SEASON_DURATION});
 if(typeof config!=='string'||config.length>1024)throw Error('Invalid versioned season configuration.');
 let row;try{row=JSON.parse(config);}catch{throw Error('Invalid versioned season configuration JSON.');}
 if(!row||Array.isArray(row)||Object.keys(row).sort().join()!=='endsAt,id,startsAt,version'||row.version!==1||row.id!=='season-zero')throw Error('Unsupported season configuration.');
 const startsAt=configuredSeasonStart(row.startsAt),endsAt=configuredTimestamp(row.endsAt,4102444800000+SEASON_DURATION);
 if(startsAt===null||endsAt===null||endsAt-startsAt!==SEASON_DURATION)throw Error('Season Zero must retain its 28-day duration.');
 if(oldStart!==null&&oldStart!==startsAt)throw Error('Conflicting legacy and versioned season starts.');
 return Object.freeze({version:1,id:row.id,startsAt,endsAt});
}
export function seasonLifecycle(now,season){
 if(discoverySlot(now)<0)throw Error('Exploration clock is unavailable.');
 const state=season===null?'unscheduled':now<season.startsAt?'scheduled':now<season.endsAt?'active':'closed';
 return {version:1,now,state,season:season===null?null:{...season},enrollmentOpen:state==='active',closeOut:{strategy:'retain-earned-progress',allowStartedExpeditionsToFinish:true,earnedRewardsRemainClaimable:true,resetCoreProgress:false}};
}
