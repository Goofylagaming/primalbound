const day=86400000;
const aest=10*3600000;
const firstSaturday=Date.UTC(2026,10,7)-aest;
const rotation=['Fossil Spotlight','Species Spotlight','Regional Invasion','Guardian Outbreak','Supply Weekend','Special Operation'];

export function livingEventCalendar(now){
 const week=Math.floor((now-firstSaturday)/(7*day));
 return [week,week+1].map(index=>{
  const startsAt=firstSaturday+index*7*day;
  const endsAt=startsAt+2*day;
  return {
   id:'weekend-'+startsAt,
   name:rotation[((index%rotation.length)+rotation.length)%rotation.length],
   startsAt,endsAt,
   state:now<startsAt?'upcoming':now<endsAt?'active':'ended',
  };
 }).filter(event=>event.state!=='ended');
}
