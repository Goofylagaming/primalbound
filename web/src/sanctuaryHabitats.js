import {missionAwayIds} from './missionState.js';

export const HABITATS=['Forest','Wetlands','Plains','Desert','Alpine'];

export function normalizeHabitats(raw,dinos){
 return Object.fromEntries(dinos.filter(dino=>dino.owned&&HABITATS.includes(raw?.[dino.id]))
  .map(dino=>[dino.id,raw[dino.id]]));
}

export function habitatReserves(save){
 const unavailable=new Set([...save.active,...missionAwayIds(save)]);
 return save.dinos.filter(dino=>dino.owned&&!dino.retired&&!unavailable.has(dino.id));
}

export function assignHabitat(save,id,habitat){
 if(habitat!==''&&!HABITATS.includes(habitat))return {ok:false,reason:'Choose a valid habitat.'};
 if(!habitatReserves(save).some(dino=>dino.id===id))return {ok:false,reason:'Only available reserve companions can be assigned.'};
 const assignments=normalizeHabitats(save.sanctuaryHabitats,save.dinos);
 if(habitat)assignments[id]=habitat;
 else delete assignments[id];
 const {sanctuaryHabitats,...rest}=save;
 return {ok:true,save:Object.keys(assignments).length?{...rest,sanctuaryHabitats:assignments}:rest};
}
