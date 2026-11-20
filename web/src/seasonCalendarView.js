const seasonDate=new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Brisbane',dateStyle:'medium',timeStyle:'short',hourCycle:'h23'});
export const formatSeasonTime=value=>seasonDate.format(new Date(value))+' AEST';

/** Shared player wording: the admin preview uses this same calendar presentation. */
export function seasonCalendarView(calendar){
 if(!calendar)return {state:'unavailable',title:'Calendar unavailable',message:'The server calendar is unavailable. Refresh to check Season Zero enrollment.',window:'',enrollmentOpen:false};
 const season=calendar.season;
 if(!season)return {state:'unscheduled',title:'Unscheduled',message:'Season Zero has not been scheduled on this server.',window:'',enrollmentOpen:false};
 const window=`Enrollment window: ${formatSeasonTime(season.startsAt)} to ${formatSeasonTime(season.endsAt)}.`;
 if(calendar.now<season.startsAt)return {state:'scheduled',title:calendar.control?.enrollmentPaused?'Scheduled · enrollment paused':'Scheduled',
  message:calendar.control?.enrollmentPaused?`Season Zero starts ${formatSeasonTime(season.startsAt)}. New enrollment is paused and will remain unavailable until resumed.`:`Season Zero opens ${formatSeasonTime(season.startsAt)}. Enrollment has not opened yet.`,window,enrollmentOpen:false};
 if(calendar.now>=season.endsAt)return {state:'closed',title:'Closed',message:'Season Zero is closed. Previously dispatched discoveries can still be extracted, and earned rewards remain claimable.',window,enrollmentOpen:false};
 if(calendar.control?.enrollmentPaused)return {state:'active',title:'Enrollment paused',message:'New Season Zero enrollment is paused. Enrolled explorers can continue their discoveries and claim earned rewards.',window,enrollmentOpen:false};
 if(calendar.version===2&&!calendar.control?.enrollmentOpen)return {state:'active',title:'Enrollment unavailable',message:'New enrollment is unavailable. Refresh the server calendar before joining Season Zero.',window,enrollmentOpen:false};
 return {state:'active',title:'Enrollment open',message:'Season Zero is open for new explorers. Enrollment is free and keeps your campaign progress.',window,enrollmentOpen:true};
}
