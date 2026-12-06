import {JOURNEY_LIMITS} from './journeyAutomationState.js';
import {equipmentBuildEditReason} from './equipmentBuildActivation.js';
import {formationOrder} from './packPresets.js';
import {missionAwayIds} from './missionState.js';

import {normalizeJourneyLoadout} from './journeyLoadoutState.js';

export function captureJourneyLoadout(save){
 return {...save,journeyLoadout:normalizeJourneyLoadout({...save,members:formationOrder(save)})};
}
export function applyJourneyLoadout(save,context={}){
 const loadout=normalizeJourneyLoadout(save.journeyLoadout),away=missionAwayIds(save);
 if(!loadout||loadout.members.some(id=>away.has(id)||!save.dinos.some(d=>d.id===id&&d.owned&&!d.retired)))return {ok:false,reason:'The saved Journey pack has an unavailable companion.'};
 const reason=equipmentBuildEditReason(save,[...new Set([...formationOrder(save),...loadout.members])],context);
 if(reason)return {ok:false,reason};
 const {members,...rules}=loadout;
 const clean={...save};for(const key of Object.keys(JOURNEY_LIMITS))delete clean[key];
 return {ok:true,save:{...clean,...rules,active:[...members],formation:[...members]}};
}
