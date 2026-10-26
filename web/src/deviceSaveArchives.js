export function listDeviceSaveRecoveryCopies(storage,saveKey){
 if(!storage)return [];
 const prefix=saveKey+"-unreadable-backup";
 try{
  const copies=[];
  for(let index=0;index<storage.length;index++){
   const key=storage.key(index);
   const suffix=key===prefix?"":typeof key==="string"&&key.startsWith(prefix+"-")?key.slice(prefix.length+1):null;
   const copyNumber=Number(suffix);
   if(suffix===null||(suffix!==""&&(!/^\d+$/.test(suffix)||copyNumber<2||copyNumber>100||String(copyNumber)!==suffix)))continue;
   const raw=storage.getItem(key);
   if(raw!==null)copies.push({key,raw});
  }
  return copies.sort((left,right)=>{
   const order=key=>key===prefix?1:Number(key.slice(prefix.length+1));
   return order(left.key)-order(right.key);
  });
 }catch{return [];}
}
