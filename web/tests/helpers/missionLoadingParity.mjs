import {createHash} from 'node:crypto';
import {newSave,species} from '../../src/game.js';
const now=1793070000000;
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
function output(result){const {save,...rest}=result;return {...rest,...(save?{missions:save.missions,bones:save.bones,idle:save.idle,chronicle:save.companionChronicle}: {})};}
export function missionParityMatrix(api){
 const rows=[];let cases=0;
 for(const route of api.SANCTUARY_MISSIONS){
  const results=[];
  for(const level of [1,24,25,50,75,100])for(const mastery of [0,5,15,30])for(const count of [1,2]){
   const s=newSave(now);s.active=['raptor'];s.formation=['raptor'];s.stage=route.stage;s.dinos=s.dinos.map(d=>({...d,level}));s.missions.completed=Math.max(20,route.requiredCompleted);s.missions.routes[route.id]=mastery;
   const crew=count===1?['rex']:['rex','tri'],q=api.quoteMission(s,route.id,crew,species,now);const sent=api.dispatchMission(s,route.id,crew,q.token,species,now);results.push(q,output(sent));
   if(sent.ok)results.push(output(api.recallMission(sent.save,sent.job.id,api.missionJobToken(sent.job),sent.job.readyAt-1)),output(api.collectMissions(sent.save,[sent.job.id],sent.job.readyAt)),output(api.collectMissions(sent.save,[sent.job.id],now-1)));
   results.push(api.quoteMission({...s,stage:Math.max(0,route.stage-1)},route.id,crew,species,now),api.quoteMission(s,route.id,crew,species,-1));cases++;
  }
  rows.push({route:route.id,digest:digest(results)});
 }
 return {cases,rows};
}
