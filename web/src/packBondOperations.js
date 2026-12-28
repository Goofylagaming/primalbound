import {bondRank} from './packBonds.js';
// PostgreSQL JSONB and human-readable backups may reorder object keys.
function stable(value){if(Array.isArray(value))return value.map(stable);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>[k,stable(value[k])]));return value;}
function signature(op,bond){
 const fields={bond,token:op.token,type:op.typeId,modifier:op.modifierId,challenge:op.challengeId||null,crew:op.crew,snapshot:op.snapshot,supply:op.supply,rareChance:op.rareChance,nodes:op.nodes.map(n=>({bones:n.bones,fossil:n.fossil,encounter:n.encounter}))};
 const text=JSON.stringify(stable(fields));let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);return (h>>>0).toString(36);
}
export function sealOperationBond(op,bond){return {...bond,pair:[...bond.pair],signature:signature(op,bond)};}
export function validateOperationBond(op){
 const b=op.packBond,marked=typeof op.token==='string'&&op.token.includes('bond-v1-');
 if(!b&&!marked)return {ok:true};
 const fail={ok:false,reason:'This trip’s Pack Bond details changed, so it cannot continue. Your cargo is still held.'};
 if(!b||!marked||b.version!==1||!Array.isArray(b.pair)||!Array.isArray(op.crew)||b.pair.length!==2||b.pair[0]===b.pair[1]||b.pair.some(id=>!op.crew.includes(id))||!Number.isSafeInteger(b.ventures)||b.ventures<3||b.ventures>63||b.rank!==bondRank(b.ventures).rank||b.rareBonus!==b.rank/100||op.challengeId||op.modifierId==='prime-territory'||!Number.isFinite(op.rareChance)||op.rareChance<0||op.rareChance>.42||!Array.isArray(op.nodes)||!Array.isArray(op.cargo)||!Number.isSafeInteger(op.cleared)||op.cleared<0||op.cleared>op.nodes.length||op.cargo.length!==op.cleared)return fail;
 if(op.cargo.some((c,i)=>!c||c.bones!==op.nodes[i]?.bones||c.fossil?.speciesId!==op.nodes[i]?.fossil?.speciesId||c.fossil?.piece!==op.nodes[i]?.fossil?.piece))return fail;
 const {signature:held,...bond}=b;
 try{return held===signature(op,bond)?{ok:true}:fail;}catch{return fail;}
}
