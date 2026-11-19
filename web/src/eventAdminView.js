import {SEASON_DURATION} from './explorationClock.js';
import {formatSeasonTime,seasonCalendarView} from './seasonCalendarView.js';
export {formatSeasonTime};

const AEST=10*60*60*1000;
export const EVENT_ACTIONS=Object.freeze({
 saveDraft:{title:'Save private draft',confirm:'Save draft'},
 discardDraft:{title:'Discard private draft',confirm:'Discard draft'},
 publishDraft:{title:'Publish Season Zero',confirm:'Publish schedule'},
 cancelSchedule:{title:'Cancel the published schedule',confirm:'Cancel schedule'},
 rollback:{title:'Restore an audited schedule',confirm:'Restore schedule'},
 pauseEnrollment:{title:'Pause new enrollment',confirm:'Pause enrollment'},
 resumeEnrollment:{title:'Resume new enrollment',confirm:'Resume enrollment'},
});

export function toAestInput(value){
 if(value===null||value===undefined||value==='')return '';
 const time=new Date(value).getTime();
 return Number.isFinite(time)?new Date(time+AEST).toISOString().slice(0,16):'';
}

/** datetime-local values are Brisbane civil time, never the browser's timezone. */
export function seasonFromAestInput(value){
 const match=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value||'');
 if(!match)throw Error('Choose a Season start in Brisbane/AEST.');
 const [,year,month,day,hour,minute]=match.map(Number);
 const start=Date.UTC(year,month-1,day,hour-10,minute);
 if(year<2026||year>2099||toAestInput(start)!==value)throw Error('Enter a valid Brisbane/AEST date between 2026 and 2099.');
 return {version:1,id:'season-zero',startsAt:new Date(start).toISOString(),endsAt:new Date(start+SEASON_DURATION).toISOString()};
}

export function eventChangeReason(value){
 const reason=String(value??'').trim();
 if(reason.length<5||reason.length>240)throw Error('Give a reason of 5 to 240 characters for the audit history.');
 if(/[\u0000-\u001f\u007f]/.test(reason))throw Error('Use a single line without control characters for the audit reason.');
 return reason;
}

export function eventPlayerCalendar(season,enrollmentPaused,now,revision=0){
 const published=season?{id:'season-zero',startsAt:new Date(season.startsAt).getTime(),endsAt:new Date(season.endsAt).getTime()}:null;
 return {version:2,now,season:published,control:{revision,enrollmentPaused,
  enrollmentOpen:Boolean(published&&!enrollmentPaused&&now>=published.startsAt&&now<published.endsAt)}};
}

export function eventPlayerPreview(season,enrollmentPaused,now,revision=0,clockProtected=false){
 return seasonCalendarView(clockProtected?null:eventPlayerCalendar(season,enrollmentPaused,now,revision));
}

export function eventLifecycle(state,now=state.now){
 if(state.clockProtected)return state.lifecycle?.state||'closed';
 if(!state.published)return 'unscheduled';
 return now<new Date(state.published.startsAt).getTime()?'scheduled':now<new Date(state.published.endsAt).getTime()?'active':'closed';
}

export function eventScheduleLocked(state,now=state.now){
 return state.locked||state.clockProtected||Boolean(state.published&&now>=new Date(state.published.startsAt).getTime());
}
