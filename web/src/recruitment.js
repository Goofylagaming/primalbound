import {species,recruitCost} from './game.js';

/** Read-only quote. Recruitment keeps the existing inclusive frontier gate. */
export function quoteRecruitment(save,id){
 const definition=species.find(s=>s.id===id);
 if(!definition)return {ok:false,code:'unknown',reason:'Unknown dinosaur.'};
 if(definition.group==='Hybrids')return {ok:false,code:'hybrid',reason:'Evolve this dinosaur in the DNA Laboratory.'};
 const dino=Array.isArray(save?.dinos)?save.dinos.find(d=>d.id===id):null;
 if(!dino)return {ok:false,code:'missing',reason:'This dinosaur record is unavailable.'};
 if(dino.owned)return {ok:false,code:'owned',reason:'This dinosaur is already recruited.'};
 if(!Number.isFinite(save.stage)||save.stage<definition.unlock)return {ok:false,code:'locked',reason:'Requires campaign level '+definition.unlock};
 if(!Number.isFinite(save.bones)||save.bones<0||save.bones>Number.MAX_SAFE_INTEGER)return {ok:false,code:'balance',reason:'Invalid Bones balance. Nothing was spent.'};
 const cost=recruitCost(definition);
 if(save.bones<cost)return {ok:false,code:'funds',cost,reason:'Need '+cost.toLocaleString('en-AU')+' Bones'};
 return {ok:true,id,cost,speciesName:definition.species};
}

/** Re-quote the exact state being committed; never charge an owned/missing record. */
export function recruitDinosaur(save,id){
 const quote=quoteRecruitment(save,id);
 if(!quote.ok)return quote;
 return {...quote,save:{...save,bones:save.bones-quote.cost,dinos:save.dinos.map(d=>d.id===id?{...d,owned:true}:d)}};
}

export function requestRecruitment({id,commit,showMessage,openLab}){
 const definition=species.find(s=>s.id===id);
 if(definition?.group==='Hybrids'){
  showMessage('Evolve this dinosaur in the DNA Laboratory.');openLab();return false;
 }
 const result=commit(current=>recruitDinosaur(current,id));
 if(!result?.ok){showMessage(result?.reason||'Recruitment was not completed. Please try again.');return false;}
 showMessage(result.speciesName+' recruited!');return true;
}
