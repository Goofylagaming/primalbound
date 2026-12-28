/** Quest progress is derived from the rest of the save. Only claims and the two chosen cosmetics are stored. */
const ID=/^[a-z0-9-]{3,48}$/;
const pick=value=>typeof value==='string'&&ID.test(value)?value:null;
export const freshQuests=()=>({version:1,claimed:[],title:null,banner:null});
export function normalizeQuests(raw){
 const claimed=Array.isArray(raw?.claimed)?[...new Set(raw.claimed.filter(id=>typeof id==='string'&&ID.test(id)))].slice(0,400):[];
 return {version:1,claimed,title:pick(raw?.title),banner:pick(raw?.banner)};
}
