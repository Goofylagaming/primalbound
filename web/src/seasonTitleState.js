import {readExploration} from './explorationState.js';

/** Stable ids, in milestone order. Bare `pathfinder` belongs to the companion chronicle. */
export const SEASON_TITLE_IDS=Object.freeze(['trail-seeker','discovery-keeper','season-zero-pathfinder']);
const SEASON_TITLE_NAMES=Object.freeze({
 'trail-seeker':'Trail Seeker',
 'discovery-keeper':'Discovery Keeper',
 'season-zero-pathfinder':'Season Zero Pathfinder',
});
const FIELDS=['version','start','earned','equipped'];
const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
const exactKeys=(value,keys)=>object(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));
const bad=()=>{throw Error('Invalid season title record. No progress changed.');};

export function seasonTitleName(id){
 return SEASON_TITLE_NAMES[id]||'';
}

/** Claim bits only. Points never add a title that was not claimed. */
export function titlesForClaims(claims){
 if(!Number.isSafeInteger(claims)||claims<0||claims>7)bad();
 return SEASON_TITLE_IDS.filter((_,index)=>(claims&(1<<index))!==0);
}

export function seasonTitleRecord(season,equipped=null){
 const earned=titlesForClaims(season?.claims??0);
 if(equipped!==null&&!earned.includes(equipped))equipped=null;
 return {version:1,start:season.start,earned,equipped};
}

/** Missing means no stored titles. Null, extra fields and mismatched claim bits fail closed. */
export function readSeasonRewards(raw,exploration){
 if(raw===undefined)return null;
 const season=readExploration(exploration).season;
 if(raw===null||!season||!exactKeys(raw,FIELDS)||raw.version!==1||raw.start!==season.start||!Array.isArray(raw.earned))bad();
 const earned=titlesForClaims(season.claims);
 if(raw.earned.length!==earned.length||raw.earned.some((id,index)=>id!==earned[index]))bad();
 if(raw.equipped!==null&&(typeof raw.equipped!=='string'||!earned.includes(raw.equipped)))bad();
 return {version:1,start:raw.start,earned:[...raw.earned],equipped:raw.equipped};
}

export function seasonTitleView(save){
 const record=readSeasonRewards(save?.operations?.seasonRewards,save?.operations?.exploration);
 return {earned:record?.earned??[],equipped:record?.equipped??null,start:record?.start??null};
}

/** Format 34 and older gain titles only from claim bits. Current saves must already store them. */
export function migrateSeasonRewards(operations,format){
 if(!operations||typeof operations!=='object'||Array.isArray(operations))return operations;
 const present=Object.hasOwn(operations,'seasonRewards');
 if(present&&(format===null||format<35))throw Error('Season titles require save format 35. No progress changed.');
 const record=readSeasonRewards(present?operations.seasonRewards:undefined,operations.exploration);
 if(record)return {...operations,seasonRewards:record};
 const season=operations.exploration===undefined?null:readExploration(operations.exploration).season;
 if(!season?.claims)return operations;
 if(format!==null&&format>=35)throw Error('Season titles are missing from this save. No progress changed.');
 return {...operations,seasonRewards:seasonTitleRecord(season,null)};
}
