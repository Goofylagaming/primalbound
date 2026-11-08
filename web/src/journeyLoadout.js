import {formationOrder} from './packPresets.js';
import {missionAwayIds} from './missionState.js';

import {normalizeJourneyLoadout} from './journeyLoadoutState.js';

export function captureJourneyLoadout(save){
 return {...save,journeyLoadout:normalizeJourneyLoadout({...save,members:formationOrder(save)})};
}
export function applyJourneyLoadout(save){
 const loadout=normalizeJourneyLoadout(save.journeyLoadout),away=missionAwayIds(save);
 if(!loadout||loadout.members.some(id=>away.has(id)||!save.dinos.some(d=>d.id===id&&d.owned&&!d.retired)))return {ok:false,reason:'The saved Journey pack has an unavailable companion.'};
 const {members,...rules}=loadout;
 return {ok:true,save:{...save,...rules,active:[...members],formation:[...members]}};
}
