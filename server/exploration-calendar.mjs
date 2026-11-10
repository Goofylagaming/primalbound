import {explorationCalendar,DISCOVERY_EPOCH} from '../web/src/explorationCatalog.js';
/** No implicit launch: an operator must explicitly schedule the one pilot. */
export function configuredSeasonStart(value){
 if(value===undefined||value==='')return null;
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.000Z$/.test(value))throw Error('Season Zero start must be a canonical UTC ISO timestamp.');
 const date=Date.parse(value);if(!Number.isSafeInteger(date)||date<DISCOVERY_EPOCH||date>4102444800000||new Date(date).toISOString()!==value)throw Error('Invalid Season Zero start date.');
 return date;
}
export function calendarResponse(now=Date.now(),value=process.env.PRIMALBOUND_SEASON_ZERO_START){return explorationCalendar(now,configuredSeasonStart(value));}
