export function listDeviceSaveRecoveryCopies(storage,saveKey){
 if(!storage)return [];
 const prefix=saveKey+"-unreadable-backup";
 const formatPrefix=saveKey+"-format-backup";
 try{
  const copies=[];
  for(let index=0;index<storage.length;index++){
   const key=storage.key(index);
   const format=recoveryCopyNumber(key,formatPrefix)!==null;
   if(!format&&recoveryCopyNumber(key,prefix)===null)continue;
   const raw=storage.getItem(key);
   if(raw!==null)copies.push({key,raw,...(format?{format:true}:{})});
  }
  return copies.sort((left,right)=>{
   return (left.format?100+recoveryCopyNumber(left.key,formatPrefix):recoveryCopyNumber(left.key,prefix))-(right.format?100+recoveryCopyNumber(right.key,formatPrefix):recoveryCopyNumber(right.key,prefix));
  });
 }catch{return [];}
}

export function removeDeviceSaveRecoveryCopy(storage,saveKey,copy){
 if(!storage||!copy||typeof copy.key!=="string"||typeof copy.raw!=="string")return {ok:false,reason:"invalid"};
 if(recoveryCopyNumber(copy.key,saveKey+"-unreadable-backup")===null&&recoveryCopyNumber(copy.key,saveKey+"-format-backup")===null)return {ok:false,reason:"invalid"};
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
