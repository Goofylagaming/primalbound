export function listDeviceSaveRecoveryCopies(storage,saveKey){
 if(!storage)return [];
 const prefix=saveKey+"-unreadable-backup";
 try{
  const copies=[];
  for(let index=0;index<storage.length;index++){
   const key=storage.key(index);
   if(recoveryCopyNumber(key,prefix)===null)continue;
   const raw=storage.getItem(key);
   if(raw!==null)copies.push({key,raw});
  }
  return copies.sort((left,right)=>{
   return recoveryCopyNumber(left.key,prefix)-recoveryCopyNumber(right.key,prefix);
  });
 }catch{return [];}
}

// Original import files and displaced saves are immutable: download, never rotate.
export function listImportRecoveryCopies(storage,saveKey){
 if(!storage)return [];
 const prefix=saveKey+"-import-archive-",copies=[];
 try{
  for(let i=0;i<storage.length;i++){
   const key=storage.key(i);
   if(typeof key!=="string"||!key.startsWith(prefix)||!/[a-f0-9]{64}/.test(key.slice(prefix.length))||key.length!==prefix.length+64)continue;
   const raw=storage.getItem(key);if(raw!==null)copies.push({key,raw});
  }
  return copies.sort((a,b)=>a.key.localeCompare(b.key));
 }catch{return [];}
}

export function removeDeviceSaveRecoveryCopy(storage,saveKey,copy){
 if(!storage||!copy||typeof copy.key!=="string"||typeof copy.raw!=="string")return {ok:false,reason:"invalid"};
 if(recoveryCopyNumber(copy.key,saveKey+"-unreadable-backup")===null)return {ok:false,reason:"invalid"};
 try{
  if(storage.getItem(copy.key)!==copy.raw)return {ok:false,reason:"changed"};
  storage.removeItem(copy.key);
  if(storage.getItem(copy.key)!==null)return {ok:false,reason:"unverified"};
  return {ok:true};
 }catch{return {ok:false,reason:"unverified"};}
}

function recoveryCopyNumber(key,prefix){
 if(key===prefix)return 1;
 if(typeof key!=="string"||!key.startsWith(prefix+"-"))return null;
 const suffix=key.slice(prefix.length+1),number=Number(suffix);
 return /^\d+$/.test(suffix)&&number>=2&&number<=100&&String(number)===suffix?number:null;
}
