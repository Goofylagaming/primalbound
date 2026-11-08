import {growthPercent} from './growth.js';
import {equippedItems} from './equipmentCatalog.js';

export function normalizeTrainingProject(project,dinos){
 if(!project||!dinos.some(dino=>dino.owned&&dino.id===project.id))return null;
 const {id,growth,gear}=project;
 if(!Number.isInteger(growth)||growth<1||growth>100||!Number.isInteger(gear)||gear<0||gear>3)return null;
 return {id,growth,gear};
}

export function saveTrainingProject(save,project){
 const {trainingProject,...rest}=save;
 if(project===null)return {ok:true,save:rest};
 const next=normalizeTrainingProject(project,save.dinos);
 return next?{ok:true,save:{...rest,trainingProject:next}}:{ok:false,reason:'Choose an owned companion and valid Growth and gear targets.'};
}

export function trainingProjectProgress(save,member){
 return {growth:growthPercent(member),gear:equippedItems(member.id,save.inventory).length};
}
