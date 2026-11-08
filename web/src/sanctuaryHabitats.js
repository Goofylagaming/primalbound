import {missionAwayIds} from './missionState.js';

export const HABITATS=['Forest','Wetlands','Plains','Desert','Alpine'];
export const HABITAT_DECORATIONS={
 Forest:'Fern Arch',Wetlands:'Reed Fountain',Plains:'Sunstone Circle',
 Desert:'Sandstone Totem',Alpine:'Frost Pine',
};
export const HABITAT_DECORATION_RESIDENTS=3;

export function normalizeHabitatDecorations(raw){
 return HABITATS.filter(habitat=>Array.isArray(raw)&&raw.includes(habitat));
}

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
 const reserves=habitatReserves(save);
 if(!reserves.some(dino=>dino.id===id))return {ok:false,reason:'Only available reserve companions can be assigned.'};
 const assignments=normalizeHabitats(save.sanctuaryHabitats,save.dinos);
 if(habitat)assignments[id]=habitat;
 else delete assignments[id];
 const decorations=normalizeHabitatDecorations(save.habitatDecorations);
 if(habitat&&!decorations.includes(habitat)&&reserves.filter(dino=>assignments[dino.id]===habitat).length>=HABITAT_DECORATION_RESIDENTS)decorations.push(habitat);
 const {sanctuaryHabitats,habitatDecorations,...rest}=save;
 return {ok:true,save:{...rest,...(Object.keys(assignments).length?{sanctuaryHabitats:assignments}:{}),
  ...(decorations.length?{habitatDecorations:normalizeHabitatDecorations(decorations)}:{})}};
}
