import {applyRetirement} from './companionRetirement.js';
import {normalizeChronicle,earnedAccolades} from './companionChronicle.js';
import {validCompanionName} from './companionName.js';
import {applyBehaviour} from './companionBehaviours.js';
export function companionRecordAction({action,readSave,readContext=()=>({}),setSave}){
 const apply=current=>action.type==='rename'?renameCompanion(current,action.id,action.name):action.type==='title'?chooseCompanionTitle(current,action.id,action.title):action.type==='retirement'&&action.planned?.review?.id===action.id?applyRetirement(current,action.planned,readContext()):action.type==='behaviour'&&action.planned?.review?.id===action.id?applyBehaviour(current,action.planned,readContext()):{ok:false,reason:'Unknown or mismatched companion action.'};
 const result=apply(readSave());if(!result.ok)return result;
 setSave(previous=>{const latest=apply(previous);return latest.ok?latest.save:previous;});return result;
}
export function renameCompanion(save,id,rawName){
 if(!save.dinos?.some(d=>d.id===id&&d.owned))return {ok:false,reason:'Choose an owned companion.'};
 const name=typeof rawName==='string'?rawName.trim().replace(/\s+/g,' '):'';
 if(!validCompanionName(name))return {ok:false,reason:'Choose a name of 2–24 characters without angle brackets or control characters.'};
 return {ok:true,save:{...save,dinos:save.dinos.map(d=>d.id===id?{...d,name}:d)}};
}
export function chooseCompanionTitle(save,id,title){
 if(!save.dinos?.some(d=>d.id===id&&d.owned))return {ok:false,reason:'Choose an owned companion.'};
 const state=normalizeChronicle(save.companionChronicle,save.dinos),old=state.records[id]||{};
 if(title!==null&&!earnedAccolades(old).some(a=>a.id===title))return {ok:false,reason:'This companion has not earned that accolade.'};
 const record={...old};if(title===null)delete record.title;else record.title=title;
 return {ok:true,save:{...save,companionChronicle:{...state,records:{...state.records,[id]:record}}}};
}
