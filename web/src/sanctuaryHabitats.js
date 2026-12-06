import {missionAwayIds} from './missionState.js';
import {HABITATS,HABITAT_DECORATION_RESIDENTS,normalizeHabitats,normalizeHabitatDecorations} from './habitatState.js';
export {HABITATS,HABITAT_DECORATIONS,HABITAT_DECORATION_RESIDENTS,normalizeHabitats,normalizeHabitatDecorations} from './habitatState.js';
export function habitatReserves(save){
 const unavailable=new Set([...save.active,...missionAwayIds(save),...[save.operations?.active?.crew,save.dungeons?.active?.crew,save.ancientHunts?.active?.snapshot?.crew,save.ancientRift?.active?.snapshot?.crew,save.primeAscent?.active?.battle?.units?.map(u=>u.id)].flatMap(ids=>Array.isArray(ids)?ids:[])]);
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

/** Applied only at egg creation. Existing incubation deadlines are immutable. */
export function sanctuaryCareReduction(save){
 const p=save?.progressionPerks;if(!p)return 0;
 const reserves=habitatReserves(save);
 return (p.legacy?.[2]||0)+HABITATS.reduce((sum,h,i)=>sum+(reserves.filter(d=>save.sanctuaryHabitats?.[d.id]===h).length>=3?(p.habitats?.[i]||0):0),0);
}
