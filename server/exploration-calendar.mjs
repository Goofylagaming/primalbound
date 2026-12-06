import {explorationCalendar} from '../web/src/explorationCatalog.js';
import {configuredSeason} from './season-lifecycle.mjs';
export {configuredSeasonStart} from './season-lifecycle.mjs';
/** Keep the v1 client calendar wire contract while accepting versioned config. */
export function calendarResponse(now=Date.now(),value=process.env.PRIMALBOUND_SEASON_ZERO_START,config=process.env.PRIMALBOUND_SEASON_CONFIG){
 const season=configuredSeason({legacyStart:value,config});
 return explorationCalendar(now,season?.startsAt??null);
}
