import {specialisationSchema} from './fieldSpecialisationState.js';
import {normalizeMissions} from './missionState.js';
export const SPECIALISATION_ROLES={__proto__:null,sentinel:['Tank','Defender','Guardian'],finisher:['Apex','Striker','Scout','Ambusher','Brawler','Hunter'],triage:['Support','Debuffer','Disruptor']};
SPECIALISATION_ROLES.herbalist=SPECIALISATION_ROLES.triage;SPECIALISATION_ROLES.excavator=SPECIALISATION_ROLES.sentinel;SPECIALISATION_ROLES.quartermaster=SPECIALISATION_ROLES.finisher;
export function specialisationReason(dino,choice,resolve){
 const roles=SPECIALISATION_ROLES[choice];if(!roles)return null;
 if(!dino?.owned)return 'Choose an owned companion.';
 if(!Number.isFinite(Number(dino?.level))||Number(dino.level)<25||Number(dino.level)>100)return 'Specialisations require 25% natural Growth.';
 if(!roles.includes(resolve(dino)?.role))return 'This specialisation requires a matching companion role.';
 return null;
}
export function validateSpecialisations(save,resolve,normalized){
 for(const job of save.missions?.active||[])if(job?.edition===2||job?.fieldRoles!==undefined){const kept=normalizeMissions(save.missions).active.find(j=>j.id===job.id);if((save.version??0)<28||job.edition!==2||!kept||(save.missions.active.filter(j=>j.id===job.id).length!==1)||['edition','missionId','members','startedAt','readyAt','bonus','fieldRoles'].some(k=>JSON.stringify(kept[k])!==JSON.stringify(job[k])))throw Error('Invalid mission field roles. The original save was kept.');}
 const parties=[save.dinos,...[save.operations?.active,save.dungeons?.active,save.ancientHunts?.active].map(r=>r?.snapshot?.party)];
 for(const party of parties)for(const d of Array.isArray(party)?party:[]){if(SPECIALISATION_ROLES[d?.behaviour]){if((save.version??0)<specialisationSchema(d.behaviour)||specialisationReason(d,d.behaviour,resolve)||normalized&&party===save.dinos&&!normalized.some(n=>n.id===d.id&&n.behaviour===d.behaviour))throw Error('Invalid companion specialisation. The original save was kept.');}}
}
