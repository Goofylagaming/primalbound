import {normalizeChronicle,earnedAccolades} from './companionChronicle.js';
import {validCompanionName} from './companionName.js';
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
