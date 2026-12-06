import {growthPercent} from './growth.js';
import {equippedItems} from './equipmentCatalog.js';

import {normalizeTrainingProject} from './trainingProjectState.js';
export {normalizeTrainingProject} from './trainingProjectState.js';

export function saveTrainingProject(save,project){
 const {trainingProject,...rest}=save;
 if(project===null)return {ok:true,save:rest};
 const next=normalizeTrainingProject(project,save.dinos);
 return next?{ok:true,save:{...rest,trainingProject:next}}:{ok:false,reason:'Choose an owned companion and valid Growth and gear targets.'};
}

export function trainingProjectProgress(save,member){
 return {growth:growthPercent(member),gear:equippedItems(member.id,save.inventory).length};
}
