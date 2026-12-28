// Stable member indices are independent of roster and formation order.
export const BOND_ALPHABET='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** Every species and a full nursery: 180 + 20. */
export const BOND_MEMBER_LIMIT=200;
export const freshPackBonds=()=>({version:1,members:[],pairs:''});
const index=(a,b)=>Math.max(a,b)*(Math.max(a,b)-1)/2+Math.min(a,b);
const invalid=()=>{throw Object.assign(new Error('Invalid Pack Bonds data. The original save was kept.'),{code:'INVALID_PACK_BONDS'});};
export function normalizePackBonds(raw,roster=[]){
 if(raw===undefined||raw===null)return freshPackBonds();
 const owned=new Set(roster.filter(d=>d?.owned).map(d=>d.id));
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||!Array.isArray(raw.members)||raw.members.length>BOND_MEMBER_LIMIT||new Set(raw.members).size!==raw.members.length||raw.members.some(id=>typeof id!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,99}$/.test(id)||!owned.has(id))||typeof raw.pairs!=='string'||raw.pairs.length!==raw.members.length*(raw.members.length-1)/2||/[^A-Za-z0-9_-]/.test(raw.pairs))invalid();
 return {version:1,members:[...raw.members],pairs:raw.pairs};
}
/** Only successful domain settlements call this; no clock or historical inference. */
export function creditPackBonds(save,crew){
 const owned=new Set((save.dinos||[]).filter(d=>d.owned).map(d=>d.id));
 if(!Array.isArray(crew)||crew.length<2||crew.length>3||new Set(crew).size!==crew.length||crew.some(id=>!owned.has(id)))return save;
 const old=normalizePackBonds(save.packBonds,save.dinos),members=[...old.members];let pairs=old.pairs;
 for(const id of crew)if(!members.includes(id)){if(members.length>=BOND_MEMBER_LIMIT)return save;pairs+='A'.repeat(members.length);members.push(id);}
 const cells=pairs.split('');
 for(let hi=1;hi<crew.length;hi++)for(let lo=0;lo<hi;lo++){const at=index(members.indexOf(crew[lo]),members.indexOf(crew[hi]));cells[at]=BOND_ALPHABET[Math.min(63,BOND_ALPHABET.indexOf(cells[at])+1)];}
 pairs=cells.join('');return pairs===old.pairs?save:{...save,packBonds:{version:1,members,pairs}};
}
