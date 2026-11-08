import {day,firstSaturday,rotationLength} from './eventWeekend.js';
const rotation=['Fossil Spotlight','Species Spotlight','Regional Invasion','Guardian Outbreak','Supply Weekend','Special Operation'];
const spotlightSpecies=['rex','tri','raptor'];

export function livingEventCalendar(now){
 const week=Math.max(0,Math.floor((now-firstSaturday)/(7*day)));
 return [week,week+1].map(index=>{
  const startsAt=firstSaturday+index*7*day;
  const endsAt=startsAt+2*day;
  return {
   id:'weekend-'+startsAt,
   name:rotation[index%rotationLength],
   ...(index%rotationLength===1?{speciesId:spotlightSpecies[Math.floor(index/rotationLength)%spotlightSpecies.length]}:{}),
   startsAt,endsAt,
   state:now<startsAt?'upcoming':now<endsAt?'active':'ended',
  };
 }).filter(event=>event.state!=='ended');
}
