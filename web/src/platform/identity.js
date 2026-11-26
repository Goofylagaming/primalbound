/** Account-link policy. This does not write a save, call Steam, or merge World progress. */
const STEAM_ID=/^[0-9]{17}$/;

export function normaliseSteamId(value){
 const text=typeof value==='string'?value:'';
 return STEAM_ID.test(text)?text:null;
}

export function reviewSteamLink(input){
 const steamId=normaliseSteamId(input?.steamId);
 const accountId=typeof input?.accountId==='string'&&input.accountId.length>0&&input.accountId.length<=80?input.accountId:null;
 const existing=normaliseSteamId(input?.existingSteamId);
 const decision={copySaves:false,mergeWorld:false,worldSave:'unchanged',steamId};
 if(!steamId)return {...decision,steamId:null,ok:false,action:'none',reason:'Steam is not available.'};
 if(!accountId)return {...decision,ok:false,action:'refuse',reason:'Sign in to a Primalbound account before linking Steam.'};
 if(existing&&existing!==steamId)return {...decision,ok:false,action:'refuse',reason:'This account is already linked to a different Steam user.'};
 if(existing===steamId)return {...decision,ok:true,action:'unchanged',reason:'This Steam user is already linked. Saves stay where they are.'};
 return {...decision,ok:true,action:'link',reason:'Link this Steam user to the signed-in account. World saves and account saves stay where they are.'};
}
