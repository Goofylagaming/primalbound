/** Campaign frontier (`save.stage`). Stage 1,000 is 14 hours. Stage 6,000 and later is 24 hours. */
export const OFFLINE_CAP_MS=12*60*60*1000;
export const OFFLINE_CAP_MAX_MS=24*60*60*1000;
export function offlineCapMs(save){
 return OFFLINE_CAP_MS+2*36e5*Math.min(6,((save?.stage|0)/1000)|0);
}
export function formatOfflineDuration(ms){
 const minutes=Math.max(0,Math.floor((Number(ms)||0)/60000));
 const hours=Math.floor(minutes/60),mins=minutes%60;
 const hourLabel=hours===1?'1 hour':hours+' hours';
 const minuteLabel=mins===1?'1 minute':mins+' minutes';
 if(hours&&mins)return hourLabel+' '+minuteLabel;
 return hours?hourLabel:minuteLabel;
}
